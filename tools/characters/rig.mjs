// Khung xương 2D và cách vẽ chung của mọi nhân vật: chibi kiểu hoạt hình châu Á, nét viền sẫm, tô bóng một mảng,
// ánh sáng từ trên bên trái, quay mặt sang phải. Một ô là 96×128 đơn vị, chân đứng ở GROUND.
export const [W, H] = [96, 128];
export const INK = "#33263a";
const GROUND = 126;
const RAD = Math.PI / 180;

/** Góc tính bằng độ: 0 là thẳng xuống, dương là về phía trước (bên phải). */
const step = ([x, y], a, l) => [x + Math.sin(a * RAD) * l, y + Math.cos(a * RAD) * l];
const n = (v) => Math.round(v * 100) / 100;
const pt = (p) => `${n(p[0])} ${n(p[1])}`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Đoạn từ t0 tới t1 (0-2: khớp vai/hông, khuỷu/gối, cổ tay/cổ chân) của một chi hai đốt. */
function part([a, b, c], t0, t1) {
  const at = (t) => (t <= 1 ? mix(a, b, t) : mix(b, c, t - 1));
  return `M${pt(at(t0))}${t0 < 1 && t1 > 1 ? `L${pt(b)}` : ""}L${pt(at(t1))}`;
}
/** Chi: viền, các mảng màu `[t0, t1, màu, màu bóng, rộng thêm]`, bóng là vệt hẹp lệch xuống dưới bên phải. */
function limb(p, w, bands) {
  const line = (d, color, width, cap = "round") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(width)}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
  let out = bands.map(([a, b, , , x = 0], i) => line(part(p, a, b), INK, w + x + 3, i ? "butt" : "round")).join("");
  for (const [i, [a, b, c, s, x = 0]] of [...bands.entries()].reverse()) {
    const cap = i ? "butt" : "round";
    out += line(part(p, a, b), c, w + x, cap) + `<g transform="translate(${n(w * 0.2)} ${n(w * 0.14)})">${line(part(p, a, b), s, (w + x) * 0.42, "butt")}</g>`;
    if (i < bands.length - 1) {
      const [q, r] = [b <= 1 ? [p[0], p[1]] : [p[1], p[2]], b <= 1 ? b : b - 1];
      const m = mix(q[0], q[1], r);
      const len = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) || 1;
      const [nx, ny] = [(-(q[1][1] - q[0][1]) / len) * (w + x) * 0.5, ((q[1][0] - q[0][0]) / len) * (w + x) * 0.5];
      out += line(`M${pt([m[0] - nx, m[1] - ny])}L${pt([m[0] + nx, m[1] + ny])}`, INK, 1.3);
    }
  }
  return out;
}

const hand = (c, p, a, r, extra = "") =>
  `<g transform="translate(${pt(p)}) rotate(${n(-a)})"><path d="M${-r} ${r * 0.1}Q${-r} ${-r} 0 ${-r}T${r} ${r * 0.2}Q${r * 0.9} ${r * 1.35} 0 ${r * 1.4}T${-r} ${r * 0.1}z" fill="${c.skin}" stroke="${INK}" stroke-width="1.5"/><path d="M${r * 0.7} ${-r * 0.2}q${r * 0.9} ${r * 0.3} ${r * 0.3} ${r}" fill="${c.skin}" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>${extra}</g>`;
const footTurn = (a) => (Math.abs(a) < 32 ? 0 : -a * 0.85);
/** Điểm thấp nhất của bàn chân so với cổ chân, tính cả viền. */
const footLow = (a) => 0.8 + Math.max(...[[-5, 6], [13.5, 6], [4.5, -4]].map(([x, y]) => x * Math.sin(footTurn(a) * RAD) + y * Math.cos(footTurn(a) * RAD)));
const foot = (c, p, a) =>
  `<g transform="translate(${pt(p)}) rotate(${n(footTurn(a))})"><path d="M-5-4h9.5q.5 3.5 5 4.5 4 1 4 5.5h-18.5z" fill="${c.shoe}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M-5 3.5h18.2v2.5H-5z" fill="${c.sole}"/></g>`;

/* ---------- Khuôn mặt ---------- */

const FACE = "M-16-6C-18 5-14 12-4 17Q2 20 7 16.5C14 12 17.5 5 16.5-6C16-20-14-20-16-6z";
function eye(x, w, h, iris, mode) {
  const lash = `<path d="M${x - w} ${1 - h * 0.35}Q${x - w * 0.3} ${1 - h * 1.35} ${x + w} ${1 - h * 0.55}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
  if (mode === "joy") return `<path d="M${x - w} 4Q${x} ${-h} ${x + w} 4" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
  if (mode === "hurt") return `<path d="M${x - w + 0.5}-2l${w * 1.5} 3.5-${w * 1.5} 3.5" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${x > 4 ? ` transform="matrix(-1 0 0 1 ${2 * x} 0)"` : ""}/>`;
  const small = mode === "shock" ? 0.5 : 1;
  const low = mode === "sad" ? 1 : 0;
  return `<ellipse cx="${x}" cy="1.5" rx="${w}" ry="${h}" fill="#fff"/><ellipse cx="${x + 0.5}" cy="${1.8 + low}" rx="${w * 0.78 * small}" ry="${h * 0.86 * small}" fill="${iris[0]}"/><ellipse cx="${x + 0.5}" cy="${1.8 + low + h * 0.36 * small}" rx="${w * 0.55 * small}" ry="${h * 0.42 * small}" fill="${iris[1]}"/><ellipse cx="${x + 0.5}" cy="${1.3 + low}" rx="${w * 0.36 * small}" ry="${h * 0.42 * small}" fill="#1d1426"/><circle cx="${x - w * 0.18}" cy="${n(-h * 0.28 + low + 0.4)}" r="${w * 0.33 * small}" fill="#fff"/><circle cx="${x + w * 0.42}" cy="${n(h * 0.42 + 1)}" r="${w * 0.17}" fill="#fff"/>${lash}`;
}
const BROWS = { calm: [-1, 0], joy: [1.5, 1.5], keen: [-2.5, 2.5], sad: [2.5, -2.5], hurt: [-2.5, 2.5], shock: [2.5, 2.5] };
const MOUTHS = {
  calm: `<path d="M1 11.5q3.5 2 6.5-1" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`,
  keen: `<path d="M0 11.5q5 1.5 8-2.2" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`,
  joy: `<path d="M-1.5 9.5q5 1.2 10.5-.8-.5 7-5 7t-5.5-6.2z" fill="#8f2438" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M1 14q3-2 5.5-.2-1.2 1.8-3 1.8T1 14z" fill="#ff8d92"/>`,
  sad: `<path d="M1 13q3.5-3 6.5-.5" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`,
  hurt: `<path d="M-.5 12q1.8-2.5 3.5 0t3.5-.2 2.5-.6" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`,
  shock: `<ellipse cx="4" cy="12.5" rx="2.6" ry="3.3" fill="#8f2438" stroke="${INK}" stroke-width="1.4"/>`,
};

function head(c, mode, id) {
  const [l, r] = BROWS[mode];
  const eyes = c.shades?.(mode) ?? eye(-5, 4.2, 5.6, c.iris, mode) + eye(8.3, 3.5, 5.4, c.iris, mode);
  return `<clipPath id="f${id}"><path d="${FACE}"/></clipPath>
  <path d="${FACE}" fill="${c.skin}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
  <g clip-path="url(#f${id})"><path d="M-20-22H20v12Q0-3-20-9z" fill="${c.skin2}"/><path d="M18-8Q17 8 4 20h18z" fill="${c.skin2}" opacity=".7"/>
  <ellipse cx="-9.5" cy="8.5" rx="3.2" ry="1.7" fill="#ff7f8a" opacity=".55"/><ellipse cx="12" cy="8" rx="2.4" ry="1.6" fill="#ff7f8a" opacity=".55"/></g>
  <path d="M-15.5-1q-4.5-1.5-4.5 3t5.5 4.5z" fill="${c.skin}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
  ${eyes}
  <path d="M-9.5 ${-7 + l * -0.4}q4-2.5 8 ${l * -0.5}M5.5 ${-7.5 + r * -0.6}q3-2 6 ${r * -0.3}" fill="none" stroke="${c.brow}" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M4.5 6.5l1.5.6" stroke="#b8604f" stroke-width="1.2" stroke-linecap="round"/>
  ${MOUTHS[mode]}${c.mouth?.(mode) ?? ""}${c.front}`;
}

/* ---------- Dáng ---------- */

/**
 * near/far: tay chân gần và xa người xem, `[đốt trên, đốt dưới]`. `turn` nghiêng đầu, `lift` nhấc khỏi đất, `dx` dời hông.
 * `crossed` là khoanh tay: cả hai tay vẽ trước thân.
 */
export const POSES = {
  run0: { lean: 14, turn: -8, nearArm: [-55, 25], farArm: [48, 120], nearLeg: [58, 12], farLeg: [-28, -88], lift: 2, face: "keen" },
  run1: { lean: 11, turn: -6, nearArm: [-10, 70], farArm: [5, 85], nearLeg: [12, 4], farLeg: [22, -72], face: "keen" },
  run2: { lean: 14, turn: -8, nearArm: [45, 120], farArm: [-55, 25], nearLeg: [-28, -88], farLeg: [58, 12], lift: 2, face: "keen" },
  jump: { lean: 6, turn: -10, nearArm: [-115, -150], farArm: [125, 160], nearLeg: [62, -25], farLeg: [-8, -80], lift: 5, face: "joy" },
  down: { lean: -22, turn: 6, dx: -10, nearArm: [-48, -36], farArm: [70, 130], nearLeg: [84, 82], farLeg: [66, 88], face: "hurt" },
  cheer0: { lean: 0, turn: -4, nearArm: [-140, -168], farArm: [140, 168], nearLeg: [-10, -4], farLeg: [12, 6], face: "joy" },
  cheer1: { lean: 3, turn: 4, nearArm: [-118, -160], farArm: [118, 160], nearLeg: [-22, -62], farLeg: [30, -40], lift: 7, face: "joy" },
  drag: { lean: -6, turn: 2, nearArm: [74, 92], farArm: [80, 92], nearLeg: [30, 8], farLeg: [-24, -36], face: "keen" },
  show: { lean: 0, turn: -14, nearArm: [-112, 172], farArm: [112, -172], nearLeg: [-14, -6], farLeg: [16, 8], face: "calm" },
  duck: { lean: 24, turn: 6, dx: -6, nearArm: [18, 78], farArm: [40, 100], nearLeg: [78, -48], farLeg: [92, -34], face: "sad" },
  hit: { lean: -8, turn: -4, nearArm: [-72, -112], farArm: [72, 112], nearLeg: [-26, -14], farLeg: [30, 14], face: "shock" },
};

let serial = 0;
/** Vẽ nhân vật `c` ở dáng `p`; trả về SVG và chỗ hai bàn tay, hông (đơn vị ô) để cảnh game canh theo. */
export function draw(c, p) {
  const id = ++serial;
  const b = c.build;
  const legs = (hip) => ["near", "far"].map((s) => {
    const [a1, a2] = p[`${s}Leg`];
    const from = [hip[0] + (s === "near" ? -b.hips : b.hips) * 0.5, hip[1]];
    const knee = step(from, a1, b.leg * 0.5);
    return { p: [from, knee, step(knee, a2, b.leg * 0.5)], a: a2 };
  });
  // Đặt hông sao cho phần thấp nhất chạm đất
  const probe = legs([0, 0]);
  const low = Math.max(b.legW * 0.6 + 2, ...probe.map((l) => l.p[2][1] + footLow(l.a)));
  const hip = [47 + (p.dx ?? 0) - p.lean * 0.18, GROUND - (p.lift ?? 0) - low];
  const [near, far] = legs(hip);
  const up = (l, side = 0) => {
    const [x, y] = step(hip, 180 - p.lean, l);
    return [x + Math.cos(p.lean * RAD) * side, y + Math.sin(p.lean * RAD) * side];
  };
  const arm = (s) => {
    const [a1, a2] = p[`${s}Arm`];
    const from = up(b.torso - b.armW * 0.55, (s === "near" ? -1 : 1) * (b.shoulders - b.armW * 0.35));
    const elbow = step(from, a1, b.arm * 0.5);
    return { p: [from, elbow, step(elbow, a2, b.arm * 0.5)], a: a2 };
  };
  const [na, fa] = [arm("near"), arm("far")];
  const drawArm = (a, extra) => hand(c, step(a.p[2], a.a, 2), a.a, b.armW * 0.62, extra) + limb(a.p, b.armW, c.sleeve);
  const drawLeg = (l) => foot(c, l.p[2], l.a) + limb(l.p, b.legW, c.trouser);
  const neck = up(b.torso + 1);
  const tilt = p.lean * 0.45 + (p.turn ?? 0) + (c.stoop ?? 0);
  const top = `translate(${pt(neck)}) rotate(${n(tilt)}) translate(${c.stoop ? 2 : 0.5} -15) scale(${b.head * (b.faceW ?? 1)} ${b.head})`;
  const [sh, hi, t] = [b.shoulders, b.hips + b.legW * 0.35, b.torso];
  const shape = `M${-sh} ${-t + 3}Q${-sh} ${-t} ${-sh + 4} ${-t}H${sh - 4}Q${sh} ${-t} ${sh} ${-t + 3}Q${b.belly ?? sh * 0.92} ${-t * 0.4} ${hi} 3Q0 6 ${-hi} 3Q${-(b.belly ?? sh * 0.92)} ${-t * 0.4} ${-sh} ${-t + 3}z`;
  const body = `<g transform="translate(${pt(hip)}) rotate(${n(p.lean)})"><path d="M-4 ${-t - 5}h8v8h-8z" fill="${c.skin2}" stroke="${INK}" stroke-width="1.4"/><clipPath id="b${id}"><path d="${shape}"/></clipPath><path d="${shape}" fill="${c.top}"/><g clip-path="url(#b${id})">${c.wear(t, sh)}<path d="M${sh + 4} ${-t - 2}V8H${-hi * 0.2}Q${sh * 0.75} ${-t * 0.3} ${sh * 0.5} ${-t - 2}z" fill="${INK}" opacity=".16"/></g><path d="${shape}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/></g>`;
  const headSvg = `<g transform="${top}">${head(c, p.face, id)}</g>`;
  const hairBack = `<g transform="${top}">${c.back}</g>`;
  const crossed = p.crossed;
  const svg = hairBack + (crossed ? "" : drawArm(fa, "")) + drawLeg(far) + drawLeg(near) + body + (crossed ? drawArm(fa, "") + drawArm(na, c.wrist) + headSvg : drawArm(na, c.wrist) + headSvg);
  return { svg, near: na.p[2], far: fa.p[2], hip };
}
