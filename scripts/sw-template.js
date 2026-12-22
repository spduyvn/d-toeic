/* Service worker của d-toeic. Tệp này là mẫu: scripts/build-sw.mjs điền danh sách precache
   và phiên bản rồi ghi ra out/sw.js sau mỗi lần build. Không sửa out/sw.js bằng tay. */
/* eslint-disable no-restricted-globals */
const VERSION = "__VERSION__";
const BASE = "__BASE__";
const PRECACHE = __PRECACHE__;
const CACHE = "d-toeic-app-" + VERSION;
// Gói âm thanh dùng cache "d-toeic-audio-v1", do trang tự đọc/ghi (src/lib/audio-pack.ts) và không bị
// xóa khi đổi phiên bản app. Tệp .mp3 không có trong PRECACHE; fetch dưới đây chỉ thử thêm cache đó.
const APP_CACHE_PREFIX = "d-toeic-app-";
const AUDIO_CACHE = "d-toeic-audio-v1";

async function precacheAll() {
  const cache = await caches.open(CACHE);
  const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
  const todo = PRECACHE.filter((p) => !have.has(p));
  const BATCH = 16;
  for (let i = 0; i < todo.length; i += BATCH) {
    await Promise.all(
      todo.slice(i, i + BATCH).map(async (path) => {
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const res = await fetch(new Request(path, { cache: "reload" }));
            if (!res.ok) throw new Error(res.status + " " + path);
            await cache.put(path, res);
            return;
          } catch (e) {
            if (attempt === 2) throw e;
          }
        }
      }),
    );
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    precacheAll().then(() => {
      // Lần cài đầu tiên thì dùng ngay; bản cập nhật thì chờ người dùng bấm "Cập nhật".
      if (!self.registration.active) return self.skipWaiting();
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(APP_CACHE_PREFIX) && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") self.skipWaiting();
  if (data.type === "STATUS") {
    event.waitUntil(
      (async () => {
        const cache = await caches.open(CACHE);
        const keys = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
        const cached = PRECACHE.filter((p) => keys.has(p)).length;
        const reply = { type: "STATUS", version: VERSION, total: PRECACHE.length, cached, ready: cached === PRECACHE.length };
        if (event.ports && event.ports[0]) event.ports[0].postMessage(reply);
        else if (event.source) event.source.postMessage(reply);
      })(),
    );
  }
});

/** Đường dẫn trang không có phần mở rộng thì thêm "/" cuối (trailingSlash của Next). */
function normalize(pathname) {
  if (pathname.endsWith("/")) return pathname;
  const last = pathname.split("/").pop() || "";
  return last.includes(".") ? pathname : pathname + "/";
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE + "/")) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const path = req.mode === "navigate" ? normalize(url.pathname) : url.pathname;
      // Ưu tiên bộ nhớ đệm: nội dung là tĩnh và đổi theo phiên bản service worker.
      const hit = await cache.match(path, { ignoreSearch: true, ignoreVary: true });
      if (hit) return hit;
      if (path.startsWith(BASE + "/audio/")) {
        const audio = await (await caches.open(AUDIO_CACHE)).match(path, { ignoreSearch: true });
        if (audio) return audio;
      }
      try {
        return await fetch(req);
      } catch (e) {
        if (req.mode === "navigate") {
          const fallback = (await cache.match(BASE + "/404.html")) || (await cache.match(BASE + "/"));
          if (fallback) return fallback;
        }
        throw e;
      }
    })(),
  );
});
