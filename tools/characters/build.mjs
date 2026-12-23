// Dựng ảnh nhân vật game: vẽ SVG từ khung xương (rig.mjs) và thiết kế nhân vật (cast.mjs) rồi ghi
// public/game/<mã>.webp. Chạy: node tools/characters/build.mjs. Đổi FRAMES thì sửa cả src/components/games/arcade/hero.tsx.
import { mkdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { CAST, CROWD } from "./cast.mjs";
import { draw, H, POSES, W } from "./rig.mjs";

const OUT = new URL("../../public/game/", import.meta.url);
const FRAMES = ["idle", "run0", "run1", "run2", "jump", "down", "cheer0", "cheer1", "drag", "show", "duck", "hit"];
const COLS = 6;
/** Kéo dây: `pull` nâng hạ tay để bàn tay của mọi nhân vật cao bằng nhau, dây mới nằm ngang. */
const poseOf = (c, name) => {
  if (name === "idle") return c.idle;
  if (name !== "drag") return POSES[name];
  const turn = ([a, b]) => [a + (c.pull ?? 0), b + (c.pull ?? 0)];
  return { ...POSES.drag, nearArm: turn(POSES.drag.nearArm), farArm: turn(POSES.drag.farArm) };
};

async function save(name, cols, scale, list) {
  const rows = Math.ceil(list.length / cols);
  const cells = list.map(({ svg }, i) => `<svg x="${(i % cols) * W}" y="${Math.floor(i / cols) * H}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svg}</svg>`).join("");
  const size = [cols * W, rows * H];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size[0] * scale}" height="${size[1] * scale}" viewBox="0 0 ${size.join(" ")}">${cells}</svg>`;
  const file = fileURLToPath(new URL(`${name}.webp`, OUT));
  await sharp(Buffer.from(svg)).webp({ quality: 88, alphaQuality: 92, effort: 6 }).toFile(file);
  console.log(`${name}.webp: ${size.map((v) => v * scale).join("×")}, ${Math.round(statSync(file).size / 1024)} KB`);
}

mkdirSync(OUT, { recursive: true });
for (const [id, c] of Object.entries(CAST)) {
  const frames = FRAMES.map((f) => draw(c, poseOf(c, f)));
  await save(id, COLS, 2.5, frames);
  const { near, hip } = frames[FRAMES.indexOf("drag")];
  console.log(`  kéo dây: tay ${near.map(Math.round)}, hông ${hip.map(Math.round)}`);
}
await save("crowd", CROWD.length, 1.25, ["idle", "cheer0", "cheer1"].flatMap((f) => CROWD.map((c) => draw(c, poseOf(c, f)))));
