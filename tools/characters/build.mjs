// Dựng ảnh nhân vật game từ bộ Toon Characters của Kenney (CC0, xem kenney/LICENSE.txt):
// đổi màu trang phục, gắn phụ kiện vào mảnh đầu và thân (mọi dáng đều có theo), gộp các dáng cần dùng vào
// public/game/<mã>.webp. Chạy: node tools/characters/build.mjs. Đổi POSES thì sửa cả src/components/games/arcade/hero.tsx.
import { mkdirSync, readFileSync, statSync } from "node:fs";
import sharp from "sharp";

const HERE = new URL("./", import.meta.url);
/** Ô 96×128 trong tệp gốc: [cột, hàng] theo bảng của Kenney. */
const SHEET = JSON.parse(readFileSync(new URL("poses.json", HERE), "utf8"));
const POSES = ["idle", "run0", "run1", "run2", "jump", "down", "cheer0", "cheer1", "drag", "show", "duck", "hit"];
const COLS = 6;
const SCALE = 2;
const [W, H] = [96, 128];

/**
 * Tỷ lệ cơ thể: bộ gốc đầu to bằng nửa người. Thu đầu và bàn tay, kéo dài thân và chân ngay trong từng mảnh nên
 * mọi dáng đều đổi theo. Chân dài thêm thò xuống dưới ô gốc, vì vậy cắt ô lệch xuống DROP px.
 */
const SHAPE = {
  head: "matrix(.74 0 0 .74 0 1)",
  hair: "matrix(.76 0 0 .8 0 -7)",
  body: "matrix(.88 0 0 1.1 0 0)",
  leg: "matrix(.9 0 0 1.34 0 0)",
  hand: "matrix(.8 0 0 .8 0 0)",
  arm: "matrix(.88 0 0 1 0 0)",
};
const DROP = 9;
const shapeOf = (id) => (/^head/.test(id) ? SHAPE.head : /^body/.test(id) ? SHAPE.body : /^hand/.test(id) ? SHAPE.hand : /^arm/.test(id) ? SHAPE.arm : /^leg/.test(id) ? SHAPE.leg : /^(Symbol|back)/.test(id) ? SHAPE.hair : null);

const TAN = { "#BF7958": "#E8B184", "#A8603F": "#CF9266", "#955435": "#BC7C52" };
const CAP = `<path d="M-25-20Q-27-45 1-46 28-45 25-20-1-29-25-20z" fill="#f8fafc"/><path d="M25-20Q28-45 1-46 14-40 14-24z" fill="#d8dee8"/><path d="M-26-19Q0-32 27-19L25-13Q0-24-24-13z" fill="#e2e8f0"/><path d="M-24-14Q-2-25 24-14 34-10 36-5 16-13-6-13-18-14-24-14z" fill="#cbd5e1"/><path d="M1-46v18M-14-41q5 8 5 14M16-41q-5 8-5 14" fill="none" stroke="#c4cdd9" stroke-width="1.2"/>`;
const SHADES = `<path d="M-24-11h48" stroke="#eab308" stroke-width="2"/><path d="M-17-14H-2v6q-1 7-8 7-7-1-7-8zM2-14H17v5q-1 7-8 8-6-1-7-7z" fill="#1c1917" stroke="#facc15" stroke-width="1.8"/><path d="M-14-11l4 0-3 5zM5-11l4 0-3 5z" fill="#fff" opacity=".55"/>`;
const NON = `<path d="M-40-17Q-18-34 0-60 18-34 40-17 0-32-40-17z" fill="#fcd98a"/><path d="M0-60Q18-34 40-17 20-26 6-26z" fill="#e5b45c"/><path d="M-27-25Q0-37 27-25M-15-38Q0-45 15-38" fill="none" stroke="#c98f3a" stroke-width="1.6"/><path d="M-40-17Q0-32 40-17 0-25-40-17z" fill="#b97f2f"/>`;
const GLASSES = `<g fill="#fff" fill-opacity=".35" stroke="#1f2937" stroke-width="2"><rect x="-17" y="-16" width="14" height="12" rx="3"/><rect x="3" y="-16" width="14" height="12" rx="3"/><path d="M-3-11h6M-17-11h-6M17-11h6" fill="none"/></g>`;
// Áo khoác bò mở, áo thun trắng bên trong, ve áo sáng, túi ngực và đường chỉ vàng
const DENIM = `<path d="M-7-22H7L5 4H-5z" fill="#fff"/><path d="M-7-22L-5 4h-2.500L-13-21zM7-22L5 4h2.500L13-21z" fill="#356595"/><path d="M-7-23l-8 2 4 9 7-5zM7-23l8 2-4 9-7-5z" fill="#7fb0dc"/><path d="M-16-9h7v6h-7zM9-9h7v6H9z" fill="#3f75a8"/><path d="M-16-9h7M9-9h7M-8-13L-6 3M8-13L6 3" fill="none" stroke="#f3c969" stroke-width=".9" stroke-dasharray="2 1.3"/>`;
// Áo thun trắng, dây chuyền vàng, hoa hồng đỏ cài ngực
const TEE = `<path d="M-16-22Q0-12 16-22L18 1H-18z" fill="#fff"/><path d="M9-20l7-2 2 23h-8z" fill="#e3e9f0"/><path d="M-9-21Q0-5 9-21" fill="none" stroke="#eab308" stroke-width="2"/><circle cx="0" cy="-12" r="2.2" fill="#facc15"/><path d="M10-6l-3 6 6-1z" fill="#16a34a"/><circle cx="11" cy="-9" r="4.6" fill="#e11d48"/><path d="M9-9q2-4 4 0-2 3-3 1" fill="none" stroke="#881337" stroke-width="1.2"/>`;
const WATCH = `<path d="M3 20.500l9-5" stroke="#a16207" stroke-width="5"/><path d="M3 20l9-5" stroke="#facc15" stroke-width="3.4"/>`;
// Tóc vuốt ngược bóng mượt và miệng cười thay cho ria mép
const SLICK = `<path d="M-24-15Q-27-36-6-39 20-42 23-17 14-23 2-22-14-22-24-15z" fill="#23252d"/><path d="M-19-24Q-10-36 10-35M-13-27Q-4-33 14-31" fill="none" stroke="#5b6070" stroke-width="1.7" stroke-linecap="round"/><path d="M-5 0q5 5 11-1" fill="none" stroke="#7c3f22" stroke-width="2.2" stroke-linecap="round"/>`;
// Thẻ nhân viên và cà vạt
const TIE = `<path d="M-3-20h6l1 4-3 14-4-14z" fill="#ef4444"/><path d="M-8-22L0-14l8-8 3 5-7 5-4-4-4 4-7-5z" fill="#fff"/>`;

const CAST = {
  ti: {
    file: "maleAdventurer",
    all: {},
    head: { "#BF7958": "#2b2d38", "#DB855C": "#3f4252" },
    body: { "#3DBF7B": "#4d86bd", "#25A863": "#366a9e", "#BF7958": "#2b5583", "#EEA160": "#2f4a86" },
    arm: { "#3DBF7B": "#4d86bd", "#25A863": "#366a9e" },
    leg: { "#EEA160": "#3a5ba3", "#D78B49": "#2c4783", "#BF7958": "#f1f5f9" },
    // Ép chỏm tóc nhọn xuống để nằm gọn trong mũ
    flatten: /^head(Focus|Shock)?_0_Layer0_2_FILL$/,
    hat: CAP,
    badge: DENIM,
    stance: "interact",
  },
  thay: {
    file: "malePerson",
    all: TAN,
    body: { "#EEA160": "#ffffff", "#D78B49": "#dbe2ea", "#E7F3FC": "#30343f", "#BFD4E5": "#22252e", "#676AC6": "#2b3040" },
    leg: { "#676AC6": "#3a4052", "#4C4EAA": "#2b3040", "#EEA160": "#d6a85a" },
    // Bỏ khối tóc đầu bằng và ria mép của bộ gốc
    drop: /^head(Focus|Shock)?_0_Layer0_(0|3_MEMBER_1|5)_FILL$|^headShock_0_Layer0_3_MEMBER_2_FILL$/,
    hat: SLICK + SHADES,
    badge: TEE,
    wrist: WATCH,
    stance: "hold",
  },
  coba: {
    file: "femalePerson",
    all: TAN,
    body: { "#3DBF7B": "#f062a5", "#25A863": "#d13f86", "#3C3E41": "#a92a68", "#676AC6": "#34364d" },
    arm: { "#3DBF7B": "#f062a5", "#25A863": "#d13f86" },
    leg: { "#676AC6": "#34364d" },
    hat: NON,
  },
  sep: {
    file: "femaleAdventurer",
    all: {},
    head: { "#BF7958": "#4a3328", "#DB855C": "#654636", "#71A2BE": "#ef4444", "#79ADCB": "#ef4444" },
    back: { "#BF7958": "#4a3328", "#DB855C": "#654636" },
    body: { "#79ADCB": "#3b82f6", "#71A2BE": "#3b82f6", "#69A1C2": "#2f6fe0", "#5A93B4": "#2563eb", "#BF7958": "#ef4444", "#EEA160": "#334155" },
    arm: { "#79ADCB": "#3b82f6", "#71A2BE": "#3b82f6", "#69A1C2": "#2f6fe0", "#5A93B4": "#2563eb" },
    leg: { "#EEA160": "#3f4c63", "#D78B49": "#334155", "#BF7958": "#1f2937" },
    hat: GLASSES,
    badge: TIE,
    stance: "behindBack",
  },
};

const partOf = (id) => (/^head/.test(id) ? "head" : /^body/.test(id) ? "body" : /^(arm|hand)/.test(id) ? "arm" : /^leg/.test(id) ? "leg" : "back");
const recolor = (s, map = {}) => s.replace(/#[0-9A-F]{6}\b/g, (c) => map[c] ?? c);

function costume(svg, c) {
  const cut = svg.indexOf("</defs>");
  const ids = [...svg.slice(0, cut).matchAll(/<g id="([^"]+)">/g)].map((m) => m[1]);
  const lastOf = (name) => ids.filter((i) => i.startsWith(`${name}_0_`)).at(-1);
  const hats = new Set(["head", "headFocus", "headShock"].map(lastOf));
  const defs = svg.slice(0, cut).replace(/<g id="([^"]+)">([\s\S]*?)<\/g>/g, (_, id, inner) => {
    let body = recolor(inner, { ...c.all, ...c[partOf(id)] });
    if (c.flatten?.test(id)) body = `<g transform="matrix(1 0 0 .7 0 -6)">${body}</g>`;
    if (c.drop?.test(id)) body = "";
    if (hats.has(id)) body += c.hat ?? "";
    if (c.badge && id === lastOf("body")) body += c.badge;
    if (c.wrist && id === lastOf("arm")) body += c.wrist;
    const shape = shapeOf(id);
    return `<g id="${id}">${shape ? `<g transform="${shape}">${body}</g>` : body}</g>`;
  });
  // Bộ lọc bóng của tệp gốc ra viền xám khi dựng bằng librsvg nên bỏ
  return defs + svg.slice(cut).replace('filter="url(#Filter_1)"', "");
}

/** Người cổ vũ: áo và tóc khác bốn nhân vật chính, chỉ cần đứng và reo, dựng nhỏ. */
const CROWD = [
  { file: "maleAdventurer", all: {}, head: { "#BF7958": "#3b2f2a", "#DB855C": "#54433b" }, body: { "#3DBF7B": "#facc15", "#25A863": "#dba50c" }, arm: { "#3DBF7B": "#facc15", "#25A863": "#dba50c" } },
  { file: "femaleAdventurer", all: {}, body: { "#79ADCB": "#a78bfa", "#71A2BE": "#a78bfa", "#69A1C2": "#9775f5", "#5A93B4": "#7c5ce0", "#BF7958": "#7c5ce0" }, arm: { "#79ADCB": "#a78bfa", "#71A2BE": "#a78bfa", "#69A1C2": "#9775f5", "#5A93B4": "#7c5ce0" } },
  { file: "malePerson", all: TAN },
  { file: "femalePerson", all: TAN },
  { file: "maleAdventurer", all: {}, body: { "#3DBF7B": "#fb7185", "#25A863": "#e0465e" }, arm: { "#3DBF7B": "#fb7185", "#25A863": "#e0465e" } },
  { file: "femalePerson", all: TAN, body: { "#3DBF7B": "#38bdf8", "#25A863": "#0e93d1" }, arm: { "#3DBF7B": "#38bdf8", "#25A863": "#0e93d1" }, head: { "#71A2BE": "#facc15" } },
];

mkdirSync(new URL("../../public/game/", HERE), { recursive: true });

/** Xóa mẩu tay chân của ô bên cạnh lọt vào: mảng nhỏ, tách rời, chạm mép trái hoặc phải. */
async function clean(png) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const seen = new Uint8Array(w * h);
  const on = (i) => data[i * 4 + 3] > 0;
  for (let y = 0; y < h; y += 1) {
    for (const x of [0, w - 1]) {
      if (seen[y * w + x] || !on(y * w + x)) continue;
      const blob = [y * w + x];
      seen[blob[0]] = 1;
      for (let k = 0; k < blob.length; k += 1) {
        const cx = blob[k] % w;
        for (const n of [cx > 0 ? blob[k] - 1 : -1, cx < w - 1 ? blob[k] + 1 : -1, blob[k] - w, blob[k] + w]) {
          if (n >= 0 && n < w * h && !seen[n] && on(n)) {
            seen[n] = 1;
            blob.push(n);
          }
        }
      }
      if (blob.length < w * h * 0.04) for (const i of blob) data[i * 4 + 3] = 0;
    }
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

/** Dựng cả bảng của một nhân vật rồi cắt các ô `poses`, xếp vào ảnh ở hàng và cột cho trước. */
async function cells(c, poses, scale, place) {
  const svg = costume(readFileSync(new URL(`kenney/character_${c.file}.svg`, HERE), "utf8"), c);
  const tall = svg.replace(/height="640px" viewBox="0 0 864 640"/, `height="${640 + DROP}px" viewBox="0 0 864 ${640 + DROP}"`);
  const sheet = await sharp(Buffer.from(tall), { density: 72 * scale }).resize(864 * scale, (640 + DROP) * scale).png().toBuffer();
  return Promise.all(
    poses.map(async (p, i) => {
      const [x, y] = SHEET[p === "idle" ? (c.stance ?? p) : p];
      const [col, row] = place(i);
      // Dáng nằm có chân dài chạm mép phải nên cắt lệch sang
      const input = await clean(await sharp(sheet).extract({ left: (x + (p === "down" ? 6 : 0)) * scale, top: (y + DROP) * scale, width: W * scale, height: H * scale }).toBuffer());
      return { input, left: col * W * scale, top: row * H * scale };
    }),
  );
}
async function save(name, cols, rows, scale, parts) {
  const file = decodeURIComponent(new URL(`../../public/game/${name}.webp`, HERE).pathname).replace(/^\/(\w:)/, "$1");
  await sharp({ create: { width: cols * W * scale, height: rows * H * scale, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(parts).webp({ quality: 88, alphaQuality: 90, effort: 6 }).toFile(file);
  console.log(`${name}.webp: ${Math.round(statSync(file).size / 1024)} KB`);
}

for (const [id, c] of Object.entries(CAST)) await save(id, COLS, POSES.length / COLS, SCALE, await cells(c, POSES, SCALE, (i) => [i % COLS, Math.floor(i / COLS)]));
const crowd = await Promise.all(CROWD.map((c, n) => cells(c, ["idle", "cheer0", "cheer1"], 1, (i) => [n, i])));
await save("crowd", CROWD.length, 3, 1, crowd.flat());
