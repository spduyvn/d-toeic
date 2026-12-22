// Sinh icon PNG của PWA từ SVG vẽ tay (chạy khi đổi icon: npm run icons). Kết quả được commit.
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const BG = "#2752e0";
// Chữ "D" và một gạch chân (thanh tiến độ), vẽ bằng path để không phụ thuộc phông.
function glyph(scale = 1) {
  const s = (n) => 256 + (n - 256) * scale;
  return `<path fill="#fff" fill-rule="evenodd" d="M${s(150)} ${s(118)}h${84 * scale}a${128 * scale} ${128 * scale} 0 0 1 0 ${256 * scale}h-${84 * scale}z M${s(198)} ${s(166)}v${160 * scale}h${36 * scale}a${80 * scale} ${80 * scale} 0 0 0 0-${160 * scale}z"/>
  <rect x="${s(150)}" y="${s(404)}" width="${212 * scale}" height="${26 * scale}" rx="${13 * scale}" fill="#9fe7c4"/>`;
}
const regular = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${BG}"/>${glyph(1)}</svg>`;
// Maskable: nền tràn viền, hình nằm trong vùng an toàn 80%.
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${BG}"/>${glyph(0.72)}</svg>`;

mkdirSync("public/icons", { recursive: true });
writeFileSync("public/icons/icon.svg", regular);
const jobs = [
  [regular, 192, "icon-192.png"],
  [regular, 512, "icon-512.png"],
  [maskable, 192, "maskable-192.png"],
  [maskable, 512, "maskable-512.png"],
  [maskable, 180, "apple-touch-icon.png"],
];
for (const [svg, size, name] of jobs) {
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(`public/icons/${name}`);
}
console.log("Đã sinh icon trong public/icons/");
