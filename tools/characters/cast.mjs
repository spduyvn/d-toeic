// Nhân vật: tự thiết kế. Mini School và Rose Teacher chỉ gợi phong cách qua vóc dáng, trang phục, đạo cụ;
// không vẽ nét mặt hay hình xăm của người thật.
import { INK } from "./rig.mjs";

const S = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
const line = (w) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const LIGHT = { skin: "#ffdfc4", skin2: "#f3b896" };
const TAN = { skin: "#f0b98d", skin2: "#d9925f" };
const shoes = (shoe, sole) => ({ shoe, sole });

export const CAST = {
  // Cao gầy, hơi khom, ngậm tăm, mũ trắng, áo khoác bò
  ti: {
    ...LIGHT, ...shoes("#ffffff", "#c3ccd9"), brow: "#2f2735", iris: ["#5a3a28", "#c98a4b"], stoop: 5, pull: -13,
    build: { leg: 44, legW: 8, torso: 27, shoulders: 10, hips: 5.5, arm: 32, armW: 6.5, head: 0.86 },
    top: "#ffffff",
    sleeve: [[0, 1.55, "#5b9bd8", "#3b74b4", 1.5], [1.55, 2, LIGHT.skin, LIGHT.skin2]],
    trouser: [[0, 1.8, "#39508f", "#283a6e"], [1.8, 2, "#6f86c4", "#566cab", 1]],
    wear: (t, s) => `<path d="M${-s - 3} ${-t - 2}H-4L-3 8H${-s - 6}zM${s + 3} ${-t - 2}H5L4 8H${s + 6}z" fill="#5b9bd8"/><path d="M-4 ${-t}L-3 8M5 ${-t}L4 8" ${S} fill="none"/><path d="M-4 ${-t}l-5 1 1 8 5-3zM5 ${-t}l5 1-2 8-4-3z" fill="#8cc0ee" ${line(1.2)}/><path d="M${-s} -11h5M7-11h4" stroke="#ffd27a" stroke-width="1.2" stroke-dasharray="1.6 1"/><path d="M-2 ${-t + 1}Q1 ${-t + 9} 4 ${-t + 1}" fill="none" stroke="#b8c4d6" stroke-width="1.6"/>`,
    back: `<path d="M-19-6Q-23 6-17 11l1-5 4 4V-8z" fill="#2f2735" ${S}/>`,
    mouth: (m) => (m === "shock" ? "" : `<path d="M7.5 ${m === "joy" ? 11 : 10.5}l9.5 3.2" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M7.5 ${m === "joy" ? 11 : 10.5}l9.5 3.2" stroke="#ffd98a" stroke-width="1.3" stroke-linecap="round"/>`),
    front: `<path d="M-18-6q1 6 3 9l1.5-6 3 3 1-5 4 3 1-4 5 3 1-4 5 2V-12H-18z" fill="#2f2735"/><path d="M-20-7C-23-31 18-34 19.5-9 6-13-8-12-20-7z" fill="#ffffff" ${S}/><path d="M4-26.5C14-25 18.5-18 19.5-9 14-11 9-11.5 6-11.5 8-17 7-23 4-26.5z" fill="#d5dee9"/><path d="M-3-26.5Q-8-20-9-11M4-26.5Q8-20 7-12" fill="none" stroke="#a9b6c7" stroke-width="1.1"/><circle cx="0" cy="-27" r="1.8" fill="#d5dee9" stroke="${INK}" stroke-width="1.2"/><path d="M-3-12.5Q8-17 19-10 30-8 33-3 22-7 10-7.5 2-8-3-12.5z" fill="#ffffff" ${S}/><path d="M4-9.5Q20-10 33-3 22-7 10-7.5z" fill="#c3cfdd"/><path d="M-11-20q4-4 8-4.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M-14-16l5-3 1 6-5 2z" fill="#22b35e" stroke="${INK}" stroke-width="1"/>`,
    wrist: "",
    idle: { lean: 9, turn: -4, nearArm: [-30, 22], farArm: [30, 62], nearLeg: [-6, -2], farLeg: [14, 4], face: "keen" },
  },
  // Thấp đậm, tóc vuốt phồng, kính gọng vàng, sơ mi hoa hồng mở cổ, dây chuyền to
  thay: {
    ...TAN, ...shoes("#ffffff", "#e0a83a"), pull: 11, brow: "#231c2b", iris: ["#4a2d20", "#b9793f"],
    build: { leg: 31, legW: 11, torso: 27, shoulders: 14, hips: 8, belly: 16, arm: 26, armW: 8.5, head: 0.9, faceW: 1.08 },
    top: "#2b2638",
    sleeve: [[0, 0.95, "#2b2638", "#191524", 2.5], [0.95, 2, TAN.skin, TAN.skin2]],
    trouser: [[0, 2, "#f3efe6", "#cfc6b6"]],
    wear: (t, s) => `<path d="M-6 ${-t - 1}L1.5 ${-t + 14} 9 ${-t - 1}z" fill="${TAN.skin}"/><path d="M-6 ${-t - 1}L1.5 ${-t + 14} 9 ${-t - 1}M1.5 ${-t + 14}V8" ${S} fill="none"/>${[[-10, -20], [12, -17], [-7, -8], [9, -5], [-14, -3]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.3" fill="#f43f5e"/><path d="M${x - 1.5} ${y}q1.5-2.5 3 0-1.5 2-2.5.8" fill="none" stroke="#9f1239" stroke-width="1"/><path d="M${x + 2.5} ${y + 2.5}l3 1.5-3.5 1z" fill="#34d399"/>`).join("")}<path d="M-5.5 ${-t}Q1.5 ${-t + 15} 8.5 ${-t}" fill="none" stroke="#a16207" stroke-width="4.2"/><path d="M-5.5 ${-t}Q1.5 ${-t + 15} 8.5 ${-t}" fill="none" stroke="#ffd43b" stroke-width="2.8" stroke-dasharray="2.6 .7"/><circle cx="1.5" cy="${-t + 10}" r="3" fill="#ffd43b" stroke="#a16207" stroke-width="1"/><path d="M${-s - 4} 0H${s + 6}V8H${-s - 4}z" fill="#3b2a20"/><path d="M-2 0h6v5h-6z" fill="#ffd43b" stroke="${INK}" stroke-width="1"/>`,
    back: `<path d="M-17-8Q-19 2-16 6l4-2V-10z" fill="#4a4157" ${S}/>`,
    shades: (m) => {
      const down = m === "shock" || m === "hurt";
      const lens = `<g transform="translate(0 ${down ? 7 : 0})"><path d="M-17-3.5L-12-3M16-3l-3 .3" stroke="#a16207" stroke-width="2.2"/><path d="M-12.5-4.5H1v4q-1 6.5-6.5 6.5T-12.5 0zM3.5-4.5H14.5v4q-1 6-5.5 6T3.5 0z" fill="#241c2e" stroke="#ffcf33" stroke-width="1.5" stroke-linejoin="round"/><path d="M1-3h2.5" stroke="#ffd43b" stroke-width="2"/><path d="M-9.5-2.5l4 0-4 5zM6-2.5l3 0-3 4.5z" fill="#9aa5ff" opacity=".75"/></g>`;
      return (down ? `<path d="M-8.5-3.5q3-4 6.5 0M5-3.5q3-4 6 0" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><circle cx="-5" cy="-2.5" r="1.5" fill="${INK}"/><circle cx="8" cy="-2.5" r="1.5" fill="${INK}"/>` : "") + lens;
    },
    front: `<path d="M-17-5Q-18-12-15-15L15-15q2 3 1.5 9-2-5-5-6.5-12-2-23 0-2 4-3 9.5z" fill="#4a4157"/><path d="M-17-10C-23-22-15-33-3-32 10-37 25-29 21-18 19-12 14-11 9-13-1-9-10-10-17-10z" fill="#231c2b" ${S}/><path d="M-12-17Q-10-27 3-27 13-28 17-22M-6-14Q0-22 14-18" fill="none" stroke="#8b7fb0" stroke-width="2" stroke-linecap="round"/>`,
    wrist: `<path d="M-6-4.5h12" stroke="${INK}" stroke-width="5"/><path d="M-5.5-4.5h11" stroke="#ffd43b" stroke-width="3.2"/>`,
    idle: { lean: -5, turn: -3, nearArm: [-16, 100], farArm: [16, -100], crossed: true, nearLeg: [-14, -4], farLeg: [16, 6], face: "keen" },
  },
  // Nón lá, tóc tết, áo bà ba hồng
  coba: {
    ...LIGHT, ...shoes("#ffd43b", "#c98a1b"), pull: 12, brow: "#4a2b2b", iris: ["#6b2f3f", "#e0708a"],
    build: { leg: 32, legW: 9, torso: 24, shoulders: 10, hips: 6.5, arm: 28, armW: 7, head: 0.86 },
    top: "#ff86b3",
    sleeve: [[0, 1.6, "#ff86b3", "#e0558c", 1.5], [1.6, 2, LIGHT.skin, LIGHT.skin2]],
    trouser: [[0, 1.75, "#3d3552", "#292239", 2], [1.75, 2, LIGHT.skin, LIGHT.skin2, -2]],
    wear: (t, s) => `<path d="M-5 ${-t - 1}L1 ${-t + 6} 7 ${-t - 1}z" fill="${LIGHT.skin}"/><path d="M-5 ${-t - 1}L1 ${-t + 6} 7 ${-t - 1}M1 ${-t + 6}V8" fill="none" ${line(1.3)}/><path d="M1-13h.01M1-8h.01M1-3h.01" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M${-s}-6h6v6h-6zM${s - 5}-6h6v6h-6z" fill="#e0558c"/>`,
    back: `<path d="M-14-6Q-25 4-20 16-24 24-18 31l5-7Q-10 16-13 8z" fill="#3a2530" ${S}/><path d="M-21 13l8 3M-21 21l7 2" stroke="#7a4d5e" stroke-width="1.6"/><path d="M-20 26l7-1" stroke="#ffd43b" stroke-width="3.2" stroke-linecap="round"/>`,
    front: `<path d="M-17 2Q-20-14-6-17H12q7 4 5.5 17-3-4-3.5-9-6 3-13-2Q-6-4-13-3q-1 4-4 5z" fill="#3a2530" ${S}/><path d="M-10-8q5-1 7-4" stroke="#8a5a6c" stroke-width="1.7" stroke-linecap="round" fill="none"/><path d="M-32-9Q-14-22 1-38 15-23 35-10 2-20-32-9z" fill="#ffe3a1" ${S}/><path d="M1-38Q15-23 35-10 22-14 12-15 9-27 1-38z" fill="#eec06b"/><path d="M-20-16Q2-26 23-17M-11-24Q2-30 14-25" fill="none" stroke="#c88f3c" stroke-width="1.3"/><path d="M-32-9Q2-20 35-10 2-14.5-32-9z" fill="#b5782e" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`,
    wrist: "",
    idle: { lean: 0, turn: -5, nearArm: [-58, 48], farArm: [48, 150], nearLeg: [-7, -2], farLeg: [12, 4], face: "joy" },
  },
  // Tóc nâu dài, kính tròn, vest xanh, cà vạt đỏ
  sep: {
    ...LIGHT, ...shoes("#a8324a", "#6d1f33"), brow: "#5b3524", iris: ["#1f4f86", "#6cc0ff"],
    build: { leg: 37, legW: 8.5, torso: 25, shoulders: 10, hips: 6, arm: 29, armW: 6.8, head: 0.86 },
    top: "#ffffff",
    sleeve: [[0, 1.7, "#4a7dff", "#2f58d1", 1.2], [1.7, 1.85, "#ffffff", "#cfd8ea", 0.6], [1.85, 2, LIGHT.skin, LIGHT.skin2]],
    trouser: [[0, 2, "#3a4468", "#272f4d"]],
    wear: (t, s) => `<path d="M${-s - 3} ${-t - 2}H-5L1-7 0 8H${-s - 6}zM${s + 3} ${-t - 2}H7L1-7 2 8H${s + 6}z" fill="#4a7dff"/><path d="M-5 ${-t}L1-7 7 ${-t}M1-7V8" fill="none" ${line(1.3)}/><path d="M-1 ${-t + 1}h4l1 3-1.5 9-1.5 3-1.5-3-1.5-9z" fill="#ef4444" stroke="${INK}" stroke-width="1"/><path d="M7-12h4" stroke="#ffd43b" stroke-width="2.2"/>`,
    back: `<path d="M-16-14C-26-4-23 14-21 25l6-3 3 5 5-5 8 4 4-6 8 3C19 12 19-4 14-14z" fill="#6b4230" ${S}/><path d="M-18 2q-1 10 1 17M-10 10q-1 6 0 11" stroke="#a06a4c" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    front: `<g fill="#dff1ff" fill-opacity=".28" stroke="${INK}" stroke-width="1.7"><circle cx="-4.5" cy="1.5" r="7"/><circle cx="9.5" cy="1.5" r="5.8"/></g><path d="M2.5 1h1.3" stroke="${INK}" stroke-width="1.7"/><path d="M-18 6C-24-22-8-26 0-26 12-26 21-20 17.5 4 16-3 14-8 11-12 5-7-4-6-10-9-14-6-15 1-18 6z" fill="#7d4e38" ${S}/><path d="M-13-13Q-9-21 0-21M4-20Q11-19 13-13" stroke="#c48a64" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M-17-13Q0-29 17-13l1.5-3.5Q0-34-18.5-16z" fill="#ff5470" ${line(1.3)}/>`,
    wrist: "",
    idle: { lean: 0, turn: -4, nearArm: [-62, 52], farArm: [22, 105], nearLeg: [-5, -2], farLeg: [10, 4], face: "calm" },
  },
};

/** Người cổ vũ: nét đơn giản hơn, tóc và áo khác nhau. */
const fan = (skin, hair, gloss, top, shade, trousers, style) => ({
  ...skin, ...shoes("#ffffff", "#c3ccd9"), brow: hair, iris: ["#3f2a38", "#a5667f"],
  build: { leg: 32, legW: 9, torso: 24, shoulders: 10, hips: 6, arm: 28, armW: 7, head: 0.88 },
  top, sleeve: [[0, 0.85, top, shade, 1.5], [0.85, 2, skin.skin, skin.skin2]], trouser: [[0, 2, trousers, INK]],
  wear: (t) => `<path d="M-4 ${-t}Q1 ${-t + 7} 6 ${-t}z" fill="${skin.skin}" stroke="${INK}" stroke-width="1.2"/>`,
  back: { long: `<path d="M-16-12C-24 0-21 14-19 22l8-3 7 4 8-4 9 3C17 12 19-4 14-14z" fill="${hair}" ${S}/>`, buns: `<circle cx="-14" cy="-20" r="7.5" fill="${hair}" ${S}/><circle cx="15" cy="-20" r="7" fill="${hair}" ${S}/>`, short: `<path d="M-19-6Q-22 6-16 10l5-3V-8z" fill="${hair}" ${S}/>` }[style],
  front: `<path d="${style === "short" ? "M-18 4C-24-22-10-27 0-26l5-5 1 6C19-22 20-8 17 3l-3-9-4 3-2-6-5 5-4-5-5 6-5-4z" : "M-18 6C-23-20-8-26 1-26 13-26 21-18 17.5 5 15-2 14-8 12-11 3-6-6-6-12-8-15-4-16 2-18 6z"}" fill="${hair}" ${S}/><path d="M-11-15Q-6-21 3-20" stroke="${gloss}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
  wrist: "",
  idle: { lean: 0, turn: -4, nearArm: [-24, 20], farArm: [24, 30], nearLeg: [-6, -2], farLeg: [10, 4], face: "calm" },
});
export const CROWD = [
  fan(LIGHT, "#2f2735", "#7d7396", "#ffd43b", "#e0a21b", "#4a5a8f", "short"),
  fan(LIGHT, "#6b3f8f", "#b98ae0", "#a78bfa", "#7c5ce0", "#3d3552", "buns"),
  fan(TAN, "#3b2a24", "#8a6a5c", "#fb7185", "#d9465e", "#4b5563", "short"),
  fan(LIGHT, "#8a4b2c", "#d08f66", "#34d399", "#17a673", "#3a4468", "long"),
  fan(TAN, "#1f2937", "#64748b", "#38bdf8", "#0e93d1", "#6b4a33", "short"),
  fan(LIGHT, "#c2543c", "#f3a184", "#ffffff", "#c9d3e4", "#a8324a", "buns"),
];
