import { INK } from "../race/racer-art";

/** Trời đổi theo cấp: sáng, chiều, đêm. `shade` phủ tối lên hẻm. */
export const ALLEY_SKIES = [
  { sky: "linear-gradient(#7dd3fc, #e0f2fe)", shade: 0 },
  { sky: "linear-gradient(#f97316, #fde68a)", shade: 0.14 },
  { sky: "linear-gradient(#1e1b4b, #7c3aed)", shade: 0.42 },
] as const;

const Window = ({ x, y }: { x: number; y: number }) => (
  <g>
    <rect x={x} y={y} width="18" height="20" fill="#fde68a" stroke="#451a03" strokeWidth="2" />
    <path d={`M${x + 9} ${y}v20M${x} ${y + 10}h18`} stroke="#451a03" strokeWidth="1.5" />
  </g>
);
const Plant = ({ x }: { x: number }) => (
  <g>
    <path d={`M${x} 118q-12-14-4-26 4 8 6 16 2-14 12-18 0 14-8 28z`} fill="#16a34a" stroke="#14532d" strokeWidth="1.5" />
    <path d={`M${x - 6} 116h18l-3 14h-12z`} fill="#c2410c" />
  </g>
);

/** Ô 400×130 lặp lại: dãy nhà trong hẻm. */
export const alleyFar = (
  <>
    <path d="M0 60h60v-20h50v26h70V34h64v30h46V46h60v20h50v64H0z" fill="#64748b" opacity=".55" />
    <path d="M70 40v-14h12v14M210 34V18h16v16" fill="#475569" opacity=".7" />
  </>
);
export const alleyNear = (
  <>
    <path d="M0 40h96v90H0z" fill="#fbbf24" /><path d="M0 40h96v7H0z" fill="#b45309" />
    <Window x={12} y={56} /><path d="M50 76h30v54H50z" fill="#0f766e" stroke="#134e4a" strokeWidth="2" /><circle cx="74" cy="104" r="2" fill="#fde68a" />
    <path d="M96 56h84v74H96z" fill="#f1a58f" /><path d="M96 56h84v7H96z" fill="#9f1239" />
    <path d="M104 78h68v52h-68z" fill="#fef3c7" /><path d="M98 74h80l-6 13h-68z" fill="#dc2626" />
    <text x="138" y="71" textAnchor="middle" fontSize="10" fontWeight="800" fill="#7f1d1d">TRÀ ĐÁ</text>
    <path d="M118 130v-18h34v18M126 112v-9h7v9M138 112v-7h7v7" fill="#38bdf8" stroke={INK} strokeWidth="1.5" />
    <path d="M180 34h92v96h-92z" fill="#93c5fd" /><path d="M180 34h92v7h-92z" fill="#1d4ed8" />
    <Window x={192} y={50} /><Window x={240} y={50} />
    <path d="M196 86h60v44h-60z" fill="#94a3b8" stroke="#475569" strokeWidth="2" /><path d="M196 96h60M196 106h60M196 116h60" stroke="#475569" strokeWidth="1.5" />
    <path d="M272 52h128v78H272z" fill="#86efac" /><path d="M272 52h128v7H272z" fill="#166534" />
    <rect x="284" y="64" width="62" height="16" rx="3" fill="#7e22ce" /><text x="315" y="76" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fde047">KARAOKE</text>
    <path d="M296 88h36v42h-36z" fill="#713f12" stroke="#451a03" strokeWidth="2" />
    <Window x={362} y={84} /><Plant x={90} /><Plant x={266} /><Plant x={350} />
    <path d="M186 52q70 22 160 4" fill="none" stroke="#475569" strokeWidth="1.5" /><path d="M212 57l3 15h11l1-13zM240 61l2 13 9 1 2-13z" fill="#f43f5e" />
    <path d="M0 30q100 16 200 2t200-2M0 24q110 20 210 4t190-4" fill="none" stroke="#1f2937" strokeWidth="1.3" />
  </>
);

/** Vật cản để nhảy qua: thùng rác, ghế nhựa, quầy dưa. */
export function Hurdle({ kind }: { kind: number }) {
  return (
    <svg viewBox="0 0 50 44" className="h-11 w-[50px]" aria-hidden>
      {kind % 3 === 0 ? (
        <><path d="M10 12h28l-3 30H13z" fill="#16a34a" stroke={INK} strokeWidth="2" /><path d="M7 8h34v5H7zM20 4h8v4h-8z" fill="#166534" stroke={INK} strokeWidth="1.8" /><path d="M19 19v17M29 19v17" stroke="#14532d" strokeWidth="2" /></>
      ) : kind % 3 === 1 ? (
        <path d="M10 14h30l5 28h-6l-3-14H14l-3 14H5z" fill="#ef4444" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      ) : (
        <g stroke={INK} strokeWidth="1.8"><circle cx="13" cy="33" r="9.5" fill="#22c55e" /><circle cx="35" cy="33" r="9.5" fill="#22c55e" /><circle cx="24" cy="18" r="9.5" fill="#4ade80" /><path d="M24 9v18M13 24v18M35 24v18" stroke="#14532d" /></g>
      )}
    </svg>
  );
}
