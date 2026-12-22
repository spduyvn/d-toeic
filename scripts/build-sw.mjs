// Sau `next build`: liệt kê mọi tệp trong out/, tính phiên bản theo nội dung và ghi out/sw.js.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const OUT = "out";
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const SKIP = new Set(["sw.js", ".nojekyll"]);

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

// Next 16 xuất tệp dữ liệu RSC theo thư mục (tu-vung/__next.tu-vung/__PAGE__.txt) nhưng khi
// prefetch lại xin tên phẳng (tu-vung/__next.tu-vung.__PAGE__.txt), nên máy chủ tĩnh trả 404.
// Tạo thêm bản tên phẳng để chuyển trang mượt và dùng được offline.
for (const full of walk(OUT)) {
  const rel = relative(OUT, full).split(sep).join("/");
  const m = rel.match(/^(.*?)(__next\.[^/]*)\/(.+\.txt)$/);
  if (!m) continue;
  const flat = `${m[1]}${m[2]}.${m[3].split("/").join(".")}`;
  if (!existsSync(join(OUT, flat))) copyFileSync(full, join(OUT, flat));
}

const all = walk(OUT)
  .map((f) => relative(OUT, f).split(sep).join("/"))
  .filter((f) => !SKIP.has(f))
  .sort();
// Tệp âm thanh không precache (gói âm thanh tải riêng, xem src/lib/audio-pack.ts); audio/index.json thì có.
const isAudio = (f) => f.startsWith("audio/") && f.endsWith(".mp3");
const files = all.filter((f) => !isAudio(f));
const audio = all.filter(isAudio);

const hash = createHash("sha256");
const urls = [];
for (const f of files) {
  hash.update(f);
  hash.update(readFileSync(join(OUT, f)));
  // Trang: lưu theo đường dẫn thư mục (GitHub Pages phục vụ index.html ở đó).
  if (f === "index.html") urls.push(`${base}/`);
  else if (f.endsWith("/index.html")) urls.push(`${base}/${f.slice(0, -"index.html".length)}`);
  else urls.push(`${base}/${f}`);
}
const version = hash.digest("hex").slice(0, 12);

const template = readFileSync("scripts/sw-template.js", "utf8");
const sw = template
  .replace('"__VERSION__"', JSON.stringify(version))
  .replace('"__BASE__"', JSON.stringify(base))
  .replace("__PRECACHE__", JSON.stringify(urls, null, 0));
writeFileSync(join(OUT, "sw.js"), sw);
writeFileSync(join(OUT, ".nojekyll"), "");
const bytes = files.reduce((s, f) => s + statSync(join(OUT, f)).size, 0);
const audioBytes = audio.reduce((s, f) => s + statSync(join(OUT, f)).size, 0);
console.log(`sw.js: phiên bản ${version}, ${urls.length} tệp precache (${(bytes / 1024).toFixed(0)} KB), base "${base}"`);
console.log(`gói âm thanh: ${audio.length} tệp (${(audioBytes / 1024).toFixed(0)} KB), tải riêng`);
