/**
 * Ảnh Part 1 vẽ bằng SVG (viewBox 320x200). Mỗi cảnh ghép từ vài hình cơ bản: người, bàn, ghế...
 * Màu cố định (không theo chế độ tối) vì ảnh là "bức ảnh" có nền riêng.
 */
import type { ReactNode } from "react";
import type { SceneId } from "@/lib/listening/scenes";

type Pt = [number, number];
interface Arm {
  to: Pt;
  elbow?: Pt;
}

const SKIN = { a: "#f2c9a8", b: "#c98f68", c: "#8d5a3b" };
const INK = "#334155";
const WOOD = "#b7793f";
const WOOD_DARK = "#8a5a2b";

interface PersonProps {
  x: number;
  /** Đứng: mặt đất dưới chân. Ngồi: mặt ghế. */
  y: number;
  pose?: "stand" | "sit";
  facing?: 1 | -1;
  shirt: string;
  pants?: string;
  skin?: string;
  hair?: string;
  long?: boolean;
  left?: Arm;
  right?: Arm;
  hat?: "helmet" | "chef";
  /** Bước chân (đang đi). */
  walking?: boolean;
}

function Person({ x, y, pose = "stand", facing = 1, shirt, pants = INK, skin = SKIN.a, hair = "#3b2618", long, left, right, hat, walking }: PersonProps) {
  const sit = pose === "sit";
  const hip = sit ? y : y - 38;
  const shoulder = hip - 34;
  const hx = x + facing * 1;
  const hy = shoulder - 14;
  const defaultL: Arm = { to: [x - 12, hip - 2] };
  const defaultR: Arm = { to: [x + 12, hip - 2] };
  const arm = (a: Arm, sx: number) => {
    const pts = [[sx, shoulder + 3], ...(a.elbow ? [a.elbow] : []), a.to];
    return (
      <g>
        <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={shirt} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={a.to[0]} cy={a.to[1]} r={3.2} fill={skin} />
      </g>
    );
  };
  const legs = sit ? (
    <g stroke={pants} strokeWidth={8} strokeLinecap="round" fill="none">
      <polyline points={`${x - 3},${hip} ${x + facing * 22},${hip + 2} ${x + facing * 22},${hip + 30}`} />
      <polyline points={`${x + 3},${hip} ${x + facing * 26},${hip + 2} ${x + facing * 27},${hip + 30}`} />
    </g>
  ) : (
    <g stroke={pants} strokeWidth={8} strokeLinecap="round">
      <line x1={x - 4} y1={hip} x2={walking ? x - 12 : x - 6} y2={y} />
      <line x1={x + 4} y1={hip} x2={walking ? x + 12 : x + 6} y2={y} />
    </g>
  );
  return (
    <g>
      {legs}
      {long && <rect x={hx - 11} y={hy - 4} width={22} height={22} rx={8} fill={hair} />}
      <rect x={x - 11} y={shoulder} width={22} height={hip - shoulder + 2} rx={7} fill={shirt} />
      <circle cx={hx} cy={hy} r={11} fill={hair} />
      <circle cx={hx + facing * 1.5} cy={hy + 1.5} r={9.2} fill={skin} />
      <circle cx={hx + facing * 5} cy={hy} r={1.2} fill={INK} />
      {hat === "helmet" && <path d={`M${hx - 12},${hy - 2} a12,11 0 0 1 24,0 z`} fill="#facc15" stroke="#ca8a04" strokeWidth={1.5} />}
      {hat === "chef" && (
        <g fill="#ffffff" stroke="#cbd5e1">
          <rect x={hx - 9} y={hy - 18} width={18} height={10} />
          <circle cx={hx - 5} cy={hy - 20} r={6} />
          <circle cx={hx + 5} cy={hy - 20} r={6} />
        </g>
      )}
      {arm(left ?? defaultL, x - 8)}
      {arm(right ?? defaultR, x + 8)}
    </g>
  );
}

function Room({ wall = "#e2e8f0", floor = "#cbd5e1", horizon = 150 }: { wall?: string; floor?: string; horizon?: number }) {
  return (
    <g>
      <rect width={320} height={horizon} fill={wall} />
      <rect y={horizon} width={320} height={200 - horizon} fill={floor} />
    </g>
  );
}

function Outdoors({ horizon = 140 }: { horizon?: number }) {
  return (
    <g>
      <rect width={320} height={horizon} fill="#bae6fd" />
      <rect y={horizon} width={320} height={200 - horizon} fill="#86efac" />
      <circle cx={280} cy={30} r={14} fill="#fde68a" />
    </g>
  );
}

function Desk({ x, y, w, h = 6 }: { x: number; y: number; w: number; h?: number }) {
  return (
    <g fill={WOOD}>
      <rect x={x} y={y} width={w} height={h} rx={2} />
      <rect x={x + 6} y={y + h} width={5} height={186 - y - h} fill={WOOD_DARK} />
      <rect x={x + w - 11} y={y + h} width={5} height={186 - y - h} fill={WOOD_DARK} />
    </g>
  );
}

function Chair({ x, y, facing = 1 }: { x: number; y: number; facing?: 1 | -1 }) {
  const back = facing === 1 ? x - 14 : x + 10;
  return (
    <g fill="#475569">
      <rect x={back} y={y - 38} width={5} height={40} rx={2} />
      <rect x={x - 14} y={y} width={28} height={5} rx={2} />
      <rect x={x - 2} y={y + 5} width={4} height={180 - y} />
      <rect x={x - 12} y={184} width={24} height={3} rx={1.5} />
    </g>
  );
}

function Plant({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-9,0 h18 l-3,16 h-12 z" fill="#c2410c" />
      <ellipse cx={-6} cy={-8} rx={6} ry={11} fill="#16a34a" transform="rotate(-25 -6 -8)" />
      <ellipse cx={6} cy={-8} rx={6} ry={11} fill="#22c55e" transform="rotate(25 6 -8)" />
      <ellipse cx={0} cy={-13} rx={5} ry={12} fill="#15803d" />
    </g>
  );
}

function Box({ x, y, w = 30, h = 22 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#d6a565" stroke="#a16207" strokeWidth={1} />
      <rect x={x + w / 2 - 3} y={y} width={6} height={h} fill="#e7c38f" />
    </g>
  );
}

function Bicycle({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g fill="none" stroke={INK} strokeWidth={2.5}>
      <circle cx={x - 18} cy={y} r={13} />
      <circle cx={x + 18} cy={y} r={13} />
      <polyline points={`${x - 18},${y} ${x - 4},${y - 20} ${x + 12},${y - 20} ${x + 18},${y} ${x},${y} ${x - 4},${y - 20}`} stroke={color} strokeWidth={3} />
      <line x1={x + 12} y1={y - 20} x2={x + 10} y2={y - 28} />
      <line x1={x + 5} y1={y - 29} x2={x + 15} y2={y - 27} strokeWidth={3} />
      <line x1={x - 4} y1={y - 20} x2={x - 6} y2={y - 26} />
      <line x1={x - 12} y1={y - 27} x2={x} y2={y - 27} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

const SCENES: Record<SceneId, () => ReactNode> = {
  "office-typing": () => (
    <>
      <Room />
      <rect x={20} y={20} width={90} height={70} fill="#e0f2fe" stroke="#94a3b8" strokeWidth={4} />
      <line x1={65} y1={20} x2={65} y2={90} stroke="#94a3b8" strokeWidth={3} />
      <Chair x={140} y={130} />
      <Person x={142} y={128} pose="sit" shirt="#7c3aed" long hair="#1f2937" right={{ elbow: [168, 118], to: [190, 116] }} left={{ elbow: [160, 122], to: [184, 117] }} />
      <Desk x={160} y={118} w={140} />
      <path d="M180,116 h44 l-6,-2 h-32 z" fill="#64748b" />
      <path d="M190,114 l6,-34 h40 l-6,34 z" fill="#475569" />
      <path d="M195,110 l5,-26 h31 l-5,26 z" fill="#93c5fd" />
      <Plant x={272} y={102} />
    </>
  ),
  "shelf-boxes": () => (
    <>
      <Room wall="#e7e5e4" floor="#a8a29e" horizon={165} />
      {[40, 90, 140].map((y) => (
        <rect key={y} x={30} y={y} width={260} height={6} fill="#57534e" />
      ))}
      <rect x={30} y={30} width={6} height={140} fill="#44403c" />
      <rect x={284} y={30} width={6} height={140} fill="#44403c" />
      <rect x={157} y={30} width={6} height={140} fill="#44403c" />
      {[44, 80, 116, 175, 211, 247].map((x, i) => (
        <Box key={`a${x}`} x={x} y={i % 2 ? 66 : 62} w={30} h={i % 2 ? 24 : 28} />
      ))}
      {[48, 90, 180, 230].map((x) => (
        <Box key={`b${x}`} x={x} y={110} w={36} h={30} />
      ))}
      {[60, 110, 190, 240].map((x) => (
        <Box key={`c${x}`} x={x} y={14} w={32} h={26} />
      ))}
    </>
  ),
  "meeting-chart": () => (
    <>
      <Room />
      <rect x={190} y={28} width={112} height={78} fill="#ffffff" stroke="#64748b" strokeWidth={3} />
      {[[205, 40], [228, 30], [251, 50], [274, 60]].map(([x, h]) => (
        <rect key={x} x={x} y={96 - h} width={14} height={h} fill={x === 274 ? "#16a34a" : "#2563eb"} />
      ))}
      <line x1={200} y1={96} x2={294} y2={96} stroke={INK} strokeWidth={2} />
      <Person x={165} y={186} shirt="#0f766e" skin={SKIN.b} right={{ elbow: [182, 90], to: [204, 70] }} />
      <Person x={42} y={136} pose="sit" shirt="#be123c" long hair="#7c2d12" />
      <Person x={100} y={136} pose="sit" shirt="#1d4ed8" skin={SKIN.c} hair="#111827" />
      <rect x={14} y={126} width={126} height={8} rx={2} fill={WOOD} />
      <rect x={20} y={134} width={114} height={46} fill={WOOD_DARK} opacity={0.85} />
      <rect x={40} y={118} width={18} height={8} fill="#f8fafc" />
      <rect x={98} y={118} width={18} height={8} fill="#f8fafc" />
    </>
  ),
  "bench-newspaper": () => (
    <>
      <Outdoors />
      <rect x={244} y={60} width={14} height={90} fill="#78350f" />
      <circle cx={251} cy={50} r={38} fill="#15803d" />
      <circle cx={226} cy={70} r={22} fill="#16a34a" />
      <rect x={70} y={98} width={160} height={8} rx={2} fill={WOOD_DARK} />
      <rect x={70} y={112} width={160} height={6} rx={2} fill={WOOD_DARK} />
      <Person x={150} y={138} pose="sit" shirt="#ea580c" skin={SKIN.b} left={{ elbow: [132, 126], to: [130, 114] }} right={{ elbow: [168, 126], to: [172, 114] }} />
      <rect x={126} y={104} width={50} height={30} fill="#f8fafc" stroke="#94a3b8" />
      {[111, 118, 125].map((y) => (
        <line key={y} x1={131} y1={y} x2={171} y2={y} stroke="#94a3b8" strokeWidth={2} />
      ))}
      <rect x={62} y={136} width={176} height={8} rx={2} fill={WOOD} />
      <rect x={72} y={144} width={6} height={26} fill={INK} />
      <rect x={222} y={144} width={6} height={26} fill={INK} />
    </>
  ),
  bicycles: () => (
    <>
      <rect width={320} height={130} fill="#fecaca" />
      {[30, 110, 190, 260].map((x) => (
        <rect key={x} x={x} y={25} width={40} height={50} fill="#bfdbfe" stroke="#f8fafc" strokeWidth={4} />
      ))}
      <rect y={130} width={320} height={70} fill="#d4d4d8" />
      <line x1={0} y1={130} x2={320} y2={130} stroke="#a1a1aa" strokeWidth={3} />
      {[["#dc2626", 55], ["#2563eb", 125], ["#16a34a", 195], ["#f59e0b", 265]].map(([c, x]) => (
        <Bicycle key={x} x={x as number} y={168} color={c as string} />
      ))}
    </>
  ),
  "chef-pot": () => (
    <>
      <Room wall="#f1f5f9" floor="#94a3b8" horizon={160} />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1={0} y1={20 + i * 18} x2={320} y2={20 + i * 18} stroke="#e2e8f0" strokeWidth={2} />
      ))}
      <rect x={10} y={120} width={100} height={66} fill="#cbd5e1" />
      <rect x={10} y={116} width={100} height={6} fill="#94a3b8" />
      <rect x={24} y={108} width={60} height={8} rx={2} fill="#d6a565" />
      <rect x={30} y={102} width={22} height={6} rx={3} fill="#f97316" />
      <circle cx={62} cy={104} r={5} fill="#16a34a" />
      <circle cx={74} cy={104} r={5} fill="#22c55e" />
      <Person x={150} y={186} shirt="#f8fafc" pants="#1f2937" hat="chef" skin={SKIN.b} right={{ elbow: [172, 128], to: [208, 104] }} />
      <rect x={190} y={120} width={120} height={66} fill="#475569" />
      <rect x={190} y={116} width={120} height={6} fill={INK} />
      <rect x={210} y={88} width={54} height={28} rx={3} fill="#9ca3af" stroke={INK} strokeWidth={2} />
      <rect x={202} y={92} width={8} height={4} fill={INK} />
      <rect x={264} y={92} width={8} height={4} fill={INK} />
      <line x1={208} y1={104} x2={232} y2={86} stroke="#a16207" strokeWidth={3} strokeLinecap="round" />
      {[222, 237, 252].map((x) => (
        <path key={x} d={`M${x},80 q-5,-8 0,-16 q5,-8 0,-16`} fill="none" stroke="#cbd5e1" strokeWidth={2.5} />
      ))}
    </>
  ),
  "ladder-lamp": () => (
    <>
      <Room wall="#e0e7ff" floor="#a5b4fc" horizon={175} />
      <rect width={320} height={10} fill="#c7d2fe" />
      <line x1={175} y1={10} x2={175} y2={22} stroke={INK} strokeWidth={2} />
      <path d="M163,22 h24 l-6,10 h-12 z" fill="#475569" />
      <circle cx={175} cy={36} r={5} fill="#fef08a" />
      <g stroke="#a16207" strokeWidth={5} strokeLinecap="round">
        <line x1={130} y1={186} x2={152} y2={86} />
        <line x1={186} y1={186} x2={160} y2={86} />
      </g>
      {[110, 132, 154].map((y) => (
        <line key={y} x1={136 + (186 - y) * 0.05} y1={y} x2={180 - (186 - y) * 0.06} y2={y} stroke="#a16207" strokeWidth={4} />
      ))}
      <Person x={156} y={132} shirt="#ea580c" pants="#1e3a8a" hat="helmet" skin={SKIN.c} left={{ elbow: [148, 64], to: [168, 40] }} right={{ elbow: [174, 72], to: [180, 40] }} />
    </>
  ),
  "checkout-bag": () => (
    <>
      <Room wall="#fef3c7" floor="#d6d3d1" horizon={150} />
      <rect x={20} y={20} width={100} height={60} fill="#fde68a" stroke="#d97706" strokeWidth={2} />
      {[35, 55, 75, 95].map((x) => (
        <circle key={x} cx={x} cy={50} r={7} fill={x % 40 === 35 ? "#ef4444" : "#f97316"} />
      ))}
      <Person x={105} y={186} shirt="#16a34a" long hair="#111827" skin={SKIN.b} right={{ elbow: [128, 112], to: [156, 104] }} />
      <Person x={238} y={186} facing={-1} shirt="#2563eb" skin={SKIN.a} hair="#a16207" left={{ elbow: [214, 114], to: [186, 106] }} />
      <rect x={50} y={124} width={160} height={62} fill="#78716c" />
      <rect x={46} y={118} width={168} height={8} rx={2} fill="#57534e" />
      <rect x={60} y={96} width={34} height={22} rx={2} fill="#1f2937" />
      <rect x={64} y={100} width={26} height={8} fill="#86efac" />
      <path d="M156,92 h30 l3,30 h-36 z" fill="#d6a565" stroke="#a16207" />
      <path d="M163,92 q8,-12 16,0" fill="none" stroke="#a16207" strokeWidth={2.5} />
    </>
  ),
  "suitcase-board": () => (
    <>
      <Room wall="#e5e7eb" floor="#9ca3af" horizon={160} />
      <rect x={150} y={18} width={150} height={78} rx={4} fill="#111827" />
      <rect x={160} y={26} width={60} height={7} fill="#facc15" />
      {[42, 54, 66, 78].map((y) => (
        <g key={y}>
          <rect x={160} y={y} width={50} height={5} fill="#fde68a" />
          <rect x={222} y={y} width={30} height={5} fill="#fde68a" />
          <rect x={264} y={y} width={26} height={5} fill={y === 54 ? "#4ade80" : "#fde68a"} />
        </g>
      ))}
      <rect x={52} y={140} width={34} height={42} rx={5} fill="#dc2626" />
      <line x1={58} y1={148} x2={58} y2={176} stroke="#991b1b" strokeWidth={2} />
      <line x1={80} y1={148} x2={80} y2={176} stroke="#991b1b" strokeWidth={2} />
      <circle cx={58} cy={185} r={3} fill={INK} />
      <circle cx={80} cy={185} r={3} fill={INK} />
      <line x1={78} y1={140} x2={104} y2={118} stroke={INK} strokeWidth={3} />
      <Person x={128} y={186} walking shirt="#0891b2" long hair="#6b21a8" skin={SKIN.a} left={{ elbow: [116, 128], to: [104, 118] }} right={{ to: [140, 146] }} />
    </>
  ),
  "table-set": () => (
    <>
      <Room wall="#fae8ff" floor="#e9d5ff" horizon={120} />
      <rect x={130} y={20} width={60} height={44} fill="#fef3c7" stroke={WOOD_DARK} strokeWidth={4} />
      <path d="M138,58 l14,-18 l10,10 l8,-8 l12,16 z" fill="#4ade80" />
      {[60, 250].map((x) => (
        <g key={x} fill="#7c2d12">
          <rect x={x - 3} y={84} width={6} height={64} rx={2} />
          <rect x={x - 14} y={84} width={28} height={6} rx={2} />
        </g>
      ))}
      {[110, 210].map((x) => (
        <rect key={x} x={x - 14} y={92} width={28} height={30} rx={3} fill="#7c2d12" />
      ))}
      <ellipse cx={160} cy={140} rx={120} ry={26} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={2} />
      {[[100, 138], [160, 128], [220, 138], [160, 152]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <ellipse cx={x} cy={y} rx={16} ry={6} fill="#ffffff" stroke="#94a3b8" />
          <line x1={x - 22} y1={y - 4} x2={x - 22} y2={y + 6} stroke="#64748b" strokeWidth={2} />
          <line x1={x + 22} y1={y - 4} x2={x + 22} y2={y + 6} stroke="#64748b" strokeWidth={2} />
          <rect x={x + 12} y={y - 18} width={7} height={11} fill="#bae6fd" stroke="#60a5fa" />
        </g>
      ))}
      <rect x={60} y={160} width={8} height={30} fill="#7c2d12" />
      <rect x={252} y={160} width={8} height={30} fill="#7c2d12" />
    </>
  ),
  "watering-garden": () => (
    <>
      <Outdoors horizon={130} />
      <rect x={190} y={150} width={120} height={30} rx={6} fill="#92400e" />
      {[205, 228, 251, 274, 297].map((x, i) => (
        <g key={x}>
          <line x1={x} y1={150} x2={x} y2={128 - (i % 2) * 8} stroke="#15803d" strokeWidth={3} />
          <circle cx={x} cy={124 - (i % 2) * 8} r={7} fill={["#f43f5e", "#facc15", "#a855f7", "#fb923c", "#ec4899"][i]} />
          <circle cx={x} cy={124 - (i % 2) * 8} r={2.5} fill="#fef9c3" />
        </g>
      ))}
      <Person x={120} y={186} shirt="#db2777" pants="#1e3a8a" long hair="#3b2618" skin={SKIN.b} right={{ elbow: [140, 120], to: [158, 112] }} />
      <path d="M150,104 h26 v22 h-26 z" fill="#0ea5e9" />
      <path d="M176,110 l26,-12 l2,4 l-26,14 z" fill="#0284c7" />
      <path d="M154,104 q9,-14 18,0" fill="none" stroke="#0284c7" strokeWidth={3} />
      {[[210, 106], [216, 116], [222, 126], [228, 112], [232, 122]].map(([x, y]) => (
        <ellipse key={`${x}${y}`} cx={x} cy={y} rx={1.6} ry={3} fill="#38bdf8" />
      ))}
    </>
  ),
  "phone-desk": () => (
    <>
      <Room wall="#ecfccb" floor="#bef264" horizon={150} />
      <Chair x={120} y={130} />
      <Person x={122} y={128} pose="sit" shirt="#1e40af" skin={SKIN.c} hair="#111827" left={{ elbow: [112, 104], to: [124, 82] }} right={{ elbow: [146, 120], to: [170, 116] }} />
      <rect x={120} y={74} width={7} height={16} rx={2} fill="#111827" />
      <Desk x={140} y={118} w={160} />
      <rect x={196} y={66} width={66} height={44} rx={3} fill="#1f2937" />
      <rect x={201} y={71} width={56} height={34} fill="#a5f3fc" />
      <rect x={225} y={110} width={8} height={8} fill="#1f2937" />
      <rect x={160} y={112} width={30} height={6} rx={1} fill="#475569" />
      <path d="M272,96 h16 l-2,22 h-12 z" fill="#f97316" />
      <path d="M288,101 q8,3 0,10" fill="none" stroke="#f97316" strokeWidth={3} />
    </>
  ),
  "shopping-cart": () => (
    <>
      <Room wall="#fef9c3" floor="#d6d3d1" horizon={160} />
      {[36, 78, 120].map((y, r) => (
        <g key={y}>
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x={14 + i * 30} y={y - 22} width={20} height={22} rx={3} fill={["#f97316", "#22c55e", "#3b82f6", "#eab308", "#ec4899"][(i + r * 2) % 5]} />
          ))}
          <rect x={0} y={y} width={320} height={6} fill="#a8a29e" />
        </g>
      ))}
      <Person x={118} y={188} walking shirt="#7c3aed" long hair="#1f2937" skin={SKIN.b} left={{ elbow: [134, 128], to: [156, 128] }} right={{ elbow: [140, 132], to: [158, 130] }} />
      <g fill="none" stroke="#475569" strokeWidth={3}>
        <path d="M152,126 h12 l8,38 h54 l8,-30 h-66" />
        <path d="M168,144 h64 M170,154 h60 M186,134 v30 M202,134 v30 M218,134 v30" strokeWidth={1.5} />
        <path d="M172,164 v12 h50" />
      </g>
      <circle cx={180} cy={182} r={5} fill={INK} />
      <circle cx={218} cy={182} r={5} fill={INK} />
      <rect x={184} y={118} width={16} height={18} fill="#ef4444" />
      <rect x={204} y={122} width={18} height={14} fill="#22c55e" />
    </>
  ),
  "empty-meeting-room": () => (
    <>
      <Room wall="#dbeafe" floor="#cbd5e1" horizon={125} />
      <rect x={105} y={18} width={110} height={62} rx={3} fill="#1f2937" />
      <rect x={110} y={23} width={100} height={52} fill="#93c5fd" />
      {[78, 132, 186, 240].map((x) => (
        <g key={x} fill="#475569">
          <rect x={x - 14} y={92} width={28} height={34} rx={5} />
        </g>
      ))}
      <path d="M58,122 h204 l28,34 h-260 z" fill={WOOD} />
      <rect x={30} y={156} width={260} height={8} fill={WOOD_DARK} />
      {[70, 128, 192, 250].map((x) => (
        <g key={x} fill={INK}>
          <rect x={x - 17} y={146} width={34} height={34} rx={5} />
          <rect x={x - 3} y={180} width={6} height={10} />
          <rect x={x - 14} y={189} width={28} height={4} rx={2} />
        </g>
      ))}
    </>
  ),
  "boats-dock": () => (
    <>
      <rect width={320} height={90} fill="#bae6fd" />
      <circle cx={48} cy={30} r={14} fill="#fde68a" />
      <path d="M0,90 q40,-34 90,-12 q50,-36 110,0 q60,-26 120,12 z" fill="#65a30d" />
      <rect y={90} width={320} height={110} fill="#38bdf8" />
      {[108, 128, 186].map((y) => (
        <path key={y} d={`M10,${y} q12,-5 24,0 t24,0 M250,${y + 4} q12,-5 24,0 t24,0`} fill="none" stroke="#e0f2fe" strokeWidth={2} />
      ))}
      {[["#dc2626", 62], ["#f8fafc", 160], ["#16a34a", 258]].map(([c, x]) => (
        <g key={x}>
          <path d={`M${(x as number) - 38},118 h76 l-12,24 h-52 z`} fill={c as string} stroke={INK} strokeWidth={1.5} />
          <rect x={(x as number) - 16} y={102} width={30} height={16} rx={2} fill="#fef3c7" stroke={INK} strokeWidth={1} />
          <line x1={(x as number) + 20} y1={130} x2={(x as number) + 30} y2={156} stroke="#78350f" strokeWidth={2.5} />
        </g>
      ))}
      <rect y={160} width={320} height={16} fill={WOOD} />
      {Array.from({ length: 16 }, (_, i) => (
        <line key={i} x1={i * 20 + 10} y1={160} x2={i * 20 + 10} y2={176} stroke={WOOD_DARK} strokeWidth={1.5} />
      ))}
      {[30, 92, 190, 288].map((x) => (
        <rect key={x} x={x - 4} y={150} width={8} height={46} rx={2} fill={WOOD_DARK} />
      ))}
    </>
  ),
  "painting-wall": () => (
    <>
      <Room wall="#f1f5f9" floor="#d6d3d1" horizon={165} />
      <path d="M170,20 h150 v145 h-138 v-40 h-12 z" fill="#5eead4" />
      <Person x={118} y={188} shirt="#f59e0b" pants="#1e3a8a" skin={SKIN.c} hair="#111827" right={{ elbow: [140, 104], to: [156, 86] }} />
      <line x1={152} y1={92} x2={174} y2={62} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <rect x={166} y={42} width={12} height={34} rx={5} fill="#14b8a6" stroke="#0f766e" />
      <path d="M54,162 h32 l-3,26 h-26 z" fill="#94a3b8" stroke="#64748b" />
      <ellipse cx={70} cy={162} rx={16} ry={4} fill="#14b8a6" />
      <path d="M55,160 q15,-20 30,0" fill="none" stroke="#64748b" strokeWidth={2} />
    </>
  ),
  "stairs-walking": () => (
    <>
      <rect width={320} height={200} fill="#e2e8f0" />
      <rect x={16} y={18} width={70} height={48} fill="#bfdbfe" stroke="#f8fafc" strokeWidth={4} />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x={0} y={92 + i * 15} width={100 + i * 32} height={16} fill={i % 2 ? "#94a3b8" : "#a8b3c4"} />
      ))}
      <Person x={110} y={106} walking shirt="#2563eb" skin={SKIN.b} hair="#111827" />
      <Person x={206} y={151} walking shirt="#db2777" long hair="#7c2d12" skin={SKIN.a} right={{ elbow: [222, 96], to: [232, 106] }} />
    </>
  ),
  photocopier: () => (
    <>
      <Room wall="#ede9fe" floor="#c4b5fd" horizon={155} />
      <g fill="#94a3b8" stroke="#64748b" strokeWidth={2}>
        {[84, 118, 152].map((y) => (
          <rect key={y} x={24} y={y} width={56} height={34} />
        ))}
      </g>
      {[100, 134, 168].map((y) => (
        <rect key={y} x={44} y={y} width={16} height={4} fill={INK} />
      ))}
      <Person x={150} y={188} shirt="#0d9488" long hair="#a16207" skin={SKIN.a} left={{ elbow: [166, 126], to: [188, 114] }} right={{ elbow: [174, 128], to: [198, 114] }} />
      <rect x={180} y={118} width={104} height={70} rx={4} fill="#e2e8f0" stroke="#64748b" strokeWidth={2} />
      <rect x={180} y={108} width={104} height={12} rx={3} fill="#475569" />
      <rect x={226} y={100} width={50} height={9} rx={2} fill="#64748b" />
      <rect x={190} y={102} width={22} height={7} rx={1.5} fill="#4ade80" />
      {[138, 160].map((y) => (
        <g key={y}>
          <rect x={190} y={y} width={84} height={16} fill="#f8fafc" stroke="#94a3b8" />
          <rect x={222} y={y + 6} width={20} height={4} fill="#94a3b8" />
        </g>
      ))}
      <path d="M284,126 h22 l-4,8 h-18 z" fill="#f8fafc" stroke="#94a3b8" />
    </>
  ),
};

/** Ảnh một cảnh Part 1. `label` là nhãn cho trình đọc màn hình (để chung chung khi chưa trả lời). */
export function Scene({ id, label }: { id: SceneId; label: string }) {
  return (
    <svg viewBox="0 0 320 200" role="img" aria-label={label} className="mx-auto block w-full max-w-md overflow-hidden rounded-xl border border-line">
      {SCENES[id]()}
    </svg>
  );
}

export const SCENE_COMPONENT_IDS = Object.keys(SCENES);
