import type { ReactNode } from "react";
import type { RacerId } from "@/lib/games/racers";

export const INK = "#1f2433";
export const SKIN = "#f2b98a";

function Wheel({ x, y = 82, r = 12, hub = "#cbd5e1" }: { x: number; y?: number; r?: number; hub?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={INK} />
      <g className="race-wheel">
        <circle cx={x} cy={y} r={r * 0.62} fill={hub} />
        <path d={`M${x - r * 0.6} ${y}h${r * 1.2}M${x} ${y - r * 0.6}v${r * 1.2}`} stroke={INK} strokeWidth={r * 0.16} />
      </g>
    </g>
  );
}

/** Mặt nhìn nghiêng ba phần tư về bên phải: mắt, miệng cười. */
export function Face({ x, y, children }: { x: number; y: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx="-12" cy="2" r="3.5" fill={SKIN} stroke={INK} strokeWidth="1.5" />
      <circle r="13" fill={SKIN} stroke={INK} strokeWidth="2" />
      <circle cx="3" cy="-1" r="1.9" fill={INK} />
      <circle cx="9.5" cy="-1" r="1.9" fill={INK} />
      <path d="M2 6q4.5 4 8 0" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      {children}
    </g>
  );
}

/** Tóc, mũ, kính của từng nhân vật, vẽ quanh tâm khuôn mặt (0, 0). */
export const HEADS: Record<RacerId, ReactNode> = {
  ti: (
    <>
      <path d="M-13 0q-2 6 1 10l4-2-1-8z" fill={INK} />
      <path d="M-13-2q-2-14 13-15 13 0 14 12l11 3q2 3-2 4-18-3-36-4z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M0-17q-2 7-1 13" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
    </>
  ),
  thay: (
    <>
      <path d="M-13 1l-1-8q1-10 10-12 11-4 18 3l-1 6q-10-3-20 2l-3 9z" fill="#111827" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M-6-13q8-5 17-2" fill="none" stroke="#4b5563" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M-12-2h12" stroke="#eab308" strokeWidth="1.8" />
      <path d="M-2-5h16v5q-1 3-4 3-2 0-3-3-2 3-5 3-4-1-4-4z" fill="#1c1917" stroke="#eab308" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M1 6h9q-1 5-5 5-3 0-4-5z" fill="#fff" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
    </>
  ),
  coba: (
    <>
      <path d="M-22-4L0-23 22-4q-22 7-44 0z" fill="#fde68a" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M-10-5L0-20 10-5M-17-5h34" stroke="#b45309" strokeWidth="1" fill="none" opacity=".7" />
      <circle cx="0" cy="5" r="2" fill="#fb7185" opacity=".7" />
    </>
  ),
  sep: (
    <>
      <path d="M-13-1q-2-12 9-14 13-3 17 7-12 0-17-1-4 3-4 9z" fill="#374151" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M-1-4h7v6h-7zM8-4h6v6H8zM6-1h2M-12-1h11" fill="#ffffff66" stroke={INK} strokeWidth="1.6" />
    </>
  ),
};

const ART: Record<RacerId, ReactNode> = {
  ti: (
    <>
      <Wheel x={25} r={14} />
      <Wheel x={98} r={14} />
      <path d="M2 54l10-3 4 13-10 4z" fill="#fff" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <text x="9" y="62" textAnchor="middle" fontSize="6" fontWeight="800" fill={INK} transform="rotate(-14 9 60)">650</text>
      <path d="M10 46l24 2 6 10-22 4z" fill="#15803d" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M7 47l6-2v6l-5 1z" fill="#ef4444" stroke={INK} strokeWidth="1.5" />
      <path d="M86 46l12 36" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
      <path d="M36 58h24l18-16h11l5 12-14 20H46z" fill="#111827" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M58 60l20-18h11l4 10-15 14z" fill="#16a34a" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M66 58l14-12 6 1-13 14z" fill="#bbf7d0" />
      <path d="M18 74l32-5 2 8-32 5z" fill="#cbd5e1" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M22 46h28q4 0 4 6H24z" fill="#1f2937" stroke={INK} strokeWidth="2" />
      <path d="M82 43l4-9 7 1" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="94" cy="49" r="4" fill="#fef9c3" stroke={INK} strokeWidth="1.5" />
      <path d="M42 50l20 6-2 20" fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M42 50l20 6-2 20" fill="none" stroke="#3b82f6" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M54 75h9l9 5v4H54z" fill="#fff" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M56 80h12" stroke="#dc2626" strokeWidth="2.5" />
      <path d="M34 48q0-16 16-20l12 6-6 17z" fill="#1e3a5f" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M34 45l22 4" stroke="#7f1d1d" strokeWidth="4" />
      <path d="M44 31l-2 14M38 38l17 3" stroke="#93c5fd" strokeWidth="1.2" strokeDasharray="2 1.5" />
      <path d="M53 35l13 8 19-6" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M53 35l13 8 19-6" fill="none" stroke="#27517f" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="87" cy="36" r="4" fill={SKIN} stroke={INK} strokeWidth="1.5" />
      <Face x={58} y={17}>{HEADS.ti}</Face>
    </>
  ),
  thay: (
    <>
      <path d="M30 40q8-4 11 3l3 17H28z" fill="#f5efe2" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M40 60q-1-18 14-19 15 1 16 19z" fill="#fff" stroke={INK} strokeWidth="2" />
      <path d="M60 48l10 5" stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <path d="M60 48l10 5" stroke="#fff" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M71 53l9-2" stroke={INK} strokeWidth="7.5" strokeLinecap="round" />
      <path d="M71 53l9-2" stroke={SKIN} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M75 49l1 6" stroke="#eab308" strokeWidth="3" />
      <path d="M78 59l5-14" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="81" cy="51" r="4" fill={SKIN} stroke={INK} strokeWidth="1.5" />
      <path d="M84 57l10-19 5 1-6 18z" fill="#bae6fd" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" opacity=".9" />
      <path d="M4 61q1-7 8-7h20l6 4h50l22 3q9 2 9 11v8q0 3-4 3H8q-4 0-4-4z" fill="#f8fafc" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M6 70h112v10q0 2-3 2H8q-3 0-3-3z" fill="#1e2a4a" />
      <path d="M5 69h113" stroke="#eab308" strokeWidth="2" />
      <path d="M44 60v21M78 60v21" stroke={INK} strokeWidth="1.5" opacity=".5" />
      <path d="M68 64h6" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
      <g stroke="#7f1d1d" strokeWidth="1"><path d="M60 77l-7 3 2-5zM62 77l7 3-2-5z" fill="#16a34a" /><circle cx="61" cy="73" r="6" fill="#e11d48" /><path d="M58 73q3-5 6 0-3 4-5 1 1-3 3-1" fill="none" strokeWidth="1.3" /></g>
      <circle cx="112" cy="66" r="4" fill="#fef9c3" stroke={INK} strokeWidth="1.5" />
      <Wheel x={26} y={84} r={11} />
      <Wheel x={96} y={84} r={11} />
      <Face x={56} y={25}>{HEADS.thay}</Face>
    </>
  ),
  coba: (
    <>
      <path d="M2 74h14M4 80h10" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
      <path d="M58 52h54v28H58z" fill="#38bdf8" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M58 52h54v7H58z" fill="#e0f2fe" stroke={INK} strokeWidth="2" />
      <text x="85" y="74" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff" stroke={INK} strokeWidth=".6">BÚN</text>
      <path d="M78 38h26l-2 14H80z" fill="#9ca3af" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M75 38h32" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <g className="race-puff" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".85"><path d="M85 32q-4-5 0-9t0-9" /><path d="M96 32q-4-5 0-9t0-9" /></g>
      <path d="M14 66h46v12H14z" fill="#475569" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M26 66q-2-24 12-26 13 2 13 26z" fill="#db2777" stroke={INK} strokeWidth="2" />
      <path d="M34 66l16 2 2 9" fill="none" stroke="#111827" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M42 48l18 4" stroke="#db2777" strokeWidth="7" strokeLinecap="round" />
      <circle cx="62" cy="51" r="4" fill={SKIN} stroke={INK} strokeWidth="1.5" />
      <Wheel x={28} y={83} r={12} hub="#fda4af" />
      <Wheel x={94} y={83} r={12} hub="#fda4af" />
      <path d="M27 30q-6 14 1 20l6-6z" fill={INK} />
      <Face x={39} y={29}>{HEADS.coba}</Face>
    </>
  ),
  sep: (
    <>
      <path d="M4 56h32q10 3 12 8-2 5-12 8H4z" fill="#f8fafc" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M4 56h9v16H4z" fill="#dc2626" stroke={INK} strokeWidth="2" />
      <path d="M14 56l-6-9h14l6 9M14 72l-6 8h14l6-8" fill="#dc2626" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M62 68v12M42 88l20-8 22 8" fill="none" stroke="#64748b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Wheel x={42} y={89} r={5} />
      <Wheel x={63} y={89} r={5} />
      <Wheel x={84} y={89} r={5} />
      <path d="M36 30q-6 0-5 7l4 28h9l-2-30q0-5-6-5z" fill="#334155" stroke={INK} strokeWidth="2.5" />
      <path d="M36 60h46q5 0 5 5t-5 5H40z" fill="#334155" stroke={INK} strokeWidth="2.5" />
      <path d="M50 58h26l10 20" fill="none" stroke="#1e293b" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M84 80h13" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <path d="M44 60q-2-20 14-22 14 2 13 22z" fill="#1d4ed8" stroke={INK} strokeWidth="2" />
      <path d="M58 38l5 5-1 4z" fill="#fff" stroke={INK} strokeWidth="1" />
      <path d="M63 43l9 4-9 5z" fill="#ef4444" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M60 50l22 2" stroke="#1d4ed8" strokeWidth="7" strokeLinecap="round" />
      <path d="M83 42h13l-2 14h-9z" fill="#fef3c7" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M84 47h11" stroke="#92400e" strokeWidth="4" />
      <circle cx="84" cy="52" r="4" fill={SKIN} stroke={INK} strokeWidth="1.5" />
      <Face x={58} y={25}>{HEADS.sep}</Face>
    </>
  ),
};

/** Nhân vật ngồi trên xe, quay mặt sang phải. */
export function RacerArt({ id, className = "" }: { id: RacerId; className?: string }) {
  return <svg viewBox="-4 -4 128 102" className={className} aria-hidden focusable="false">{ART[id]}</svg>;
}
