import type { RacerId } from "@/lib/games/racers";
import { Face, HEADS, INK, SKIN } from "../race/racer-art";

const OUTFIT: Record<RacerId, { shirt: string; pants: string; shoe: string }> = {
  ti: { shirt: "#27517f", pants: "#3b82f6", shoe: "#fff" },
  thay: { shirt: "#fff", pants: "#1f2937", shoe: "#e7d3b0" },
  coba: { shirt: "#db2777", pants: "#111827", shoe: "#fda4af" },
  sep: { shirt: "#1d4ed8", pants: "#1e293b", shoe: "#78350f" },
};

function Limb({ d, color, w, cls }: { d: string; color: string; w: number; cls: string }) {
  return (
    <g className={cls}>
      <path d={d} fill="none" stroke={INK} strokeWidth={w + 3.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** Nhân vật chạy bộ (`run`) giơ tay đỡ hàng (`catch`) hoặc ngả người kéo dây (`pull`), quay mặt sang phải. */
export function RunnerArt({ id, pose, className = "" }: { id: RacerId; pose: "run" | "catch" | "pull"; className?: string }) {
  const o = OUTFIT[id];
  const run = pose === "run";
  const pull = pose === "pull";
  const leg = (cls: string) => (
    <g className={run ? cls : undefined} transform={run ? undefined : pull ? `rotate(${cls.endsWith("b") ? 8 : -24} 35 66)` : cls.endsWith("b") ? "rotate(14 35 66)" : "rotate(-10 35 66)"}>
      <path d="M35 66q7 10 3 25h9" fill="none" stroke={INK} strokeWidth="11.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M35 66q7 10 3 25" fill="none" stroke={o.pants} strokeWidth="8" strokeLinecap="round" />
      <path d="M39 92h8" stroke={o.shoe} strokeWidth="6.5" strokeLinecap="round" />
    </g>
  );
  return (
    <svg viewBox="-2 -12 82 112" className={className} aria-hidden focusable="false">
      <g transform={pull ? "rotate(-16 35 92)" : undefined}>
      {leg("run-b")}
      {run ? <Limb cls="run-arm-b" d="M36 42l-9 11 9 8" color={o.shirt} w={6.5} /> : pull ? <Limb cls="" d="M33 45l14 7 17-6" color={o.shirt} w={6.5} /> : <Limb cls="catch-arm" d="M32 42l-12-14 2-20" color={o.shirt} w={6.5} />}
      {pose === "catch" && <circle cx="22" cy="6" r="4" fill={SKIN} stroke={INK} strokeWidth="1.5" />}
      <path d="M25 68q-2-30 11-31 13 0 12 31z" fill={o.shirt} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      {id === "sep" && <path d="M42 39l5 12-5 5-3-6z" fill="#ef4444" stroke={INK} strokeWidth="1" />}
      {leg("run-a")}
      <Face x={38} y={23}>{HEADS[id]}</Face>
      {run ? (
        <Limb cls="run-arm-a" d="M37 43l10 10 11-6" color={o.shirt} w={6.5} />
      ) : pull ? (
        <>
          <Limb cls="" d="M38 43l12 5 14-4" color={o.shirt} w={6.5} />
          <circle cx="65" cy="44" r="4.5" fill={SKIN} stroke={INK} strokeWidth="1.5" />
        </>
      ) : (
        <>
          <Limb cls="catch-arm" d="M42 43l17-13 3-20" color={o.shirt} w={6.5} />
          <circle cx="62" cy="8" r="4" fill={SKIN} stroke={INK} strokeWidth="1.5" />
        </>
      )}
      </g>
    </svg>
  );
}

/** Chó xóm: chạy, vẫy đuôi, nhe răng. */
export function DogArt({ className = "" }: { className?: string }) {
  const leg = (x: number, cls: string, fill: string) => <path className={cls} style={{ transformOrigin: `${x}px 38px` }} d={`M${x} 36l-2 11 3 9h5`} fill="none" stroke={fill} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />;
  return (
    <svg viewBox="-4 -2 104 64" className={className} aria-hidden focusable="false">
      {leg(26, "dog-leg-b", "#92400e")}
      {leg(58, "dog-leg-a", "#92400e")}
      <path className="dog-tail" d="M16 28Q2 24 4 8" fill="none" stroke="#b45309" strokeWidth="6" strokeLinecap="round" />
      <path d="M14 26q4-8 18-7l24-1q14 0 14 10 0 12-14 13H28q-14 0-14-15z" fill="#d97706" stroke={INK} strokeWidth="2.2" />
      <path d="M26 39q14 4 30 0" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" />
      {leg(22, "dog-leg-a", "#d97706")}
      {leg(62, "dog-leg-b", "#d97706")}
      <path d="M58 20q0-14 14-14 8 0 11 6l11 2q3 1 2 6l-3 3-9 1 7 4q-2 5-9 5-6 4-13 1-11-3-11-14z" fill="#d97706" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M81 24l3 5 3-4 3 4 2-5z" fill="#fff" stroke={INK} strokeWidth="1" />
      <path d="M62 10L58-1l12 7zM74 7l3-9 5 11z" fill="#92400e" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <circle cx="80" cy="14" r="2.4" fill={INK} />
      <path d="M75 9l7 3" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="96" cy="16" r="3" fill={INK} />
      <path d="M59 27q5 6 12 7" fill="none" stroke="#dc2626" strokeWidth="4.5" />
    </svg>
  );
}
