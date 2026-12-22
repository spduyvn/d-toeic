// Máy chủ tĩnh nhỏ phục vụ out/ giống GitHub Pages (thư mục → index.html, thiếu → 404.html).
// Dùng: NEXT_PUBLIC_BASE_PATH=/d-toeic npm run build && BASE=/d-toeic npm run serve
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const ROOT = "out";
const BASE = process.env.BASE ?? process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const PORT = Number(process.env.PORT ?? 4173);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".opus": "audio/ogg", ".ogg": "audio/ogg",
};

createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (BASE && !p.startsWith(BASE)) {
    res.writeHead(302, { location: `${BASE}/` });
    return res.end();
  }
  p = p.slice(BASE.length) || "/";
  let file = join(ROOT, normalize(p));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  let status = 200;
  if (!existsSync(file)) {
    file = join(ROOT, "404.html");
    status = 404;
  }
  res.writeHead(status, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" });
  res.end(readFileSync(file));
}).listen(PORT, () => console.log(`Đang phục vụ out/ tại http://localhost:${PORT}${BASE}/`));
