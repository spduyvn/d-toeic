import type { ReactNode } from "react";
import type { MapId } from "@/lib/games/racers";

/** Mỗi lớp là một ô 400×130 lặp lại liền mạch: vật ở mép phải không được tràn sang ô sau. */
interface Scene {
  sky: string;
  back?: ReactNode;
  far: ReactNode;
  near: ReactNode;
  road: string;
  line: string;
}

function Block({ x, w, h, fill, lit }: { x: number; w: number; h: number; fill: string; lit: string }) {
  const cols = Math.floor((w - 6) / 11);
  const rows = Math.floor((h - 10) / 14);
  return (
    <g>
      <rect x={x} y={130 - h} width={w} height={h} fill={fill} />
      {Array.from({ length: cols * rows }, (_, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        return (c * 7 + r * 5 + x) % 3 ? <rect key={i} x={x + 6 + c * 11} y={138 - h + r * 14} width="5" height="7" fill={lit} opacity={(c + r) % 2 ? 0.9 : 0.5} /> : null;
      })}
    </g>
  );
}

function Lamp({ x }: { x: number }) {
  return (
    <g>
      <path d={`M${x} 130V62q0-8 9-8h7`} fill="none" stroke="#0f172a" strokeWidth="3" />
      <path d={`M${x + 11} 57h12l12 73h-34z`} fill="#fde68a" opacity=".13" />
      <path d={`M${x + 10} 53h14v4h-14z`} fill="#fde68a" />
    </g>
  );
}

function Shop({ x, w, wall, sign, text, awning }: { x: number; w: number; wall: string; sign: string; text: string; awning: string }) {
  return (
    <g>
      <rect x={x} y="74" width={w} height="56" fill={wall} />
      <rect x={x + 6} y="102" width={w - 12} height="28" fill="#fef3c7" opacity=".85" />
      <path d={`M${x - 3} 94h${w + 6}l-4 10H${x + 1}z`} fill={awning} />
      <rect x={x + 5} y="77" width={w - 10} height="15" rx="3" fill={sign} />
      <text x={x + w / 2} y="88.5" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#fff">{text}</text>
    </g>
  );
}

const Palm = ({ x }: { x: number }) => (
  <g>
    <path d={`M${x} 130q4-24 0-42`} stroke="#78350f" strokeWidth="5" fill="none" />
    <path d={`M${x} 88q-18-12-26 4 14-6 26-4zM${x} 88q18-12 26 4-14-6-26-4zM${x} 88q-10-20-22-14 14 2 22 14zM${x} 88q10-20 22-14-14 2-22 14z`} fill="#15803d" />
  </g>
);

const Cloud = ({ x, y }: { x: number; y: number }) => <path d={`M${x} ${y}q2-10 13-9 6-11 18-5 12-3 13 7 8 1 7 7z`} fill="#fff" opacity=".9" />;

export const SCENES: Record<MapId, Scene> = {
  saigon: {
    sky: "linear-gradient(#1e1b4b, #6d28d9 55%, #fb7185)",
    back: <circle cx="138" cy="26" r="12" fill="#fef9c3" />,
    far: (
      <>
        <Block x={4} w={42} h={78} fill="#312e81" lit="#fde68a" />
        <Block x={50} w={34} h={56} fill="#3730a3" lit="#fde68a" />
        <path d="M96 130V34q8-24 22-26 12 40 8 122z" fill="#1e1b4b" />
        <path d="M88 58h36v6H88z" fill="#4338ca" />
        <path d="M104 46v80M113 34v92" stroke="#fde68a" strokeWidth="2.5" strokeDasharray="3 6" opacity=".7" />
        <Block x={138} w={48} h={66} fill="#3730a3" lit="#fbcfe8" />
        <Block x={194} w={36} h={92} fill="#312e81" lit="#fde68a" />
        <Block x={236} w={54} h={52} fill="#4338ca" lit="#fbcfe8" />
        <Block x={300} w={38} h={84} fill="#1e1b4b" lit="#fde68a" />
        <Block x={344} w={48} h={62} fill="#3730a3" lit="#fde68a" />
      </>
    ),
    near: (
      <>
        <Shop x={10} w={78} wall="#7c2d12" sign="#dc2626" text="CÀ PHÊ" awning="#fbbf24" />
        <Lamp x={104} />
        <Shop x={146} w={70} wall="#134e4a" sign="#0891b2" text="PHỞ" awning="#f87171" />
        <Shop x={226} w={76} wall="#581c87" sign="#db2777" text="BÁNH MÌ" awning="#34d399" />
        <Lamp x={322} />
      </>
    ),
    road: "#27272f",
    line: "#fde047",
  },
  haivan: {
    sky: "linear-gradient(#38bdf8, #bae6fd 70%, #fef3c7)",
    back: <><circle cx="60" cy="28" r="14" fill="#fde047" /><Cloud x={150} y={36} /><Cloud x={290} y={24} /></>,
    far: (
      <>
        <path d="M0 130V96q34-6 60-44 22 18 36 30 26-44 54-62 26 28 48 56 24-20 44-30 30 26 52 40 30-24 52-28 28 28 54 38v34z" fill="#0f766e" />
        <path d="M0 130v-20q50-4 90-26 40 24 84 20 46-26 84-14 60 24 142 20v20z" fill="#16a34a" />
        <path d="M150 20l-13 18 8-3 6 7 5-8 9 4z" fill="#ecfeff" />
      </>
    ),
    near: (
      <>
        <path d="M0 106h400v24H0z" fill="#0284c7" />
        <path d="M10 113h34M80 120h40M170 112h30M240 121h44M330 114h36" stroke="#e0f2fe" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M262 106l4 8h34l6-8zM282 104V84l16 18z" fill="#fff" stroke="#0c4a6e" strokeWidth="1.5" strokeLinejoin="round" />
        <Palm x={60} />
        <Palm x={214} />
        <path d="M0 122h400" stroke="#f1f5f9" strokeWidth="5" />
        <path d="M20 122v8M60 122v8M100 122v8M140 122v8M180 122v8M220 122v8M260 122v8M300 122v8M340 122v8M380 122v8" stroke="#94a3b8" strokeWidth="5" />
      </>
    ),
    road: "#57534e",
    line: "#fff",
  },
  sanbay: {
    sky: "linear-gradient(#7dd3fc, #e0f2fe 75%, #fff7ed)",
    back: <><Cloud x={40} y={34} /><Cloud x={220} y={22} /></>,
    far: (
      <>
        <path d="M0 130v-36q60-26 130 0v36z" fill="#cbd5e1" />
        <path d="M8 98q54-18 114 0v14H8z" fill="#0ea5e9" />
        <path d="M30 92v20M52 88v24M76 88v24M100 92v20" stroke="#e2e8f0" strokeWidth="3" />
        <path d="M168 130V60h14v70z" fill="#e2e8f0" />
        <path d="M156 60l5-20h28l5 20z" fill="#0369a1" stroke="#e2e8f0" strokeWidth="3" />
        <path d="M175 40V26" stroke="#dc2626" strokeWidth="3" />
        <path d="M214 130v-28h176v28z" fill="#e2e8f0" />
        <path d="M222 108h160v10H222z" fill="#38bdf8" />
        <g transform="translate(262 34) rotate(-12)"><path d="M0 12q0-6 10-7h54q14 1 18 8-6 6-18 6H12Q2 19 0 12z" fill="#fff" stroke="#334155" strokeWidth="1.8" /><path d="M2 8L-6-8h9l12 13zM34 14l-14 18h9l22-18z" fill="#f43f5e" stroke="#334155" strokeWidth="1.5" strokeLinejoin="round" /></g>
      </>
    ),
    near: (
      <>
        <path d="M0 122h400v8H0z" fill="#65a30d" />
        <path d="M40 122l7-22h6l7 22z" fill="#f97316" /><path d="M44 112h12" stroke="#fff" strokeWidth="4" />
        <path d="M112 122V96h54v26z" fill="#2563eb" /><path d="M166 122v-18h15l8 10v8z" fill="#facc15" />
        <circle cx="126" cy="123" r="6" fill="#1e293b" /><circle cx="176" cy="123" r="6" fill="#1e293b" />
        <path d="M120 96V84h18v12zM142 96V80h16v16z" fill="#a16207" stroke="#451a03" strokeWidth="1.5" />
        <path d="M248 122V90" stroke="#475569" strokeWidth="3" /><path d="M248 90l28 5v8l-28 4z" fill="#f97316" />
        <path d="M340 122l7-22h6l7 22z" fill="#f97316" /><path d="M344 112h12" stroke="#fff" strokeWidth="4" />
      </>
    ),
    road: "#475569",
    line: "#fff",
  },
};

/** Lớp trôi ngang: bốn ô nối nhau, dịch đúng một ô rồi lặp. */
export function ScrollLayer({ children, seconds, className = "" }: { children: ReactNode; seconds: number; className?: string }) {
  return (
    <div className={`race-scroll absolute left-0 flex w-max ${className}`} style={{ animationDuration: `${seconds}s` }}>
      {[0, 1, 2, 3].map((i) => <svg key={i} viewBox="0 0 400 130" width="400" height="130" className="shrink-0">{children}</svg>)}
    </div>
  );
}
