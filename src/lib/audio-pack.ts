/**
 * Gói âm thanh dựng sẵn (public/audio). Không nằm trong precache của app để lần cài đầu nhẹ:
 * câu nào đã nghe thì được lưu vào cache "d-toeic-audio-v1", hoặc tải cả gói một lần để nghe offline.
 * Cache này không bị xóa khi đổi phiên bản app (xem scripts/sw-template.js).
 */
import type { AudioIndex } from "@/lib/content/schema";
import { withBase } from "./base-path";

export const AUDIO_CACHE = "d-toeic-audio-v1";
export const audioUrl = (key: string) => withBase(`/audio/${key}.mp3`);
const hasCaches = () => typeof caches !== "undefined";

let indexPromise: Promise<AudioIndex | null> | null = null;

/** Danh sách tệp của gói (được precache cùng app nên đọc được cả khi offline). */
export function fetchAudioIndex(): Promise<AudioIndex | null> {
  indexPromise ??= fetch(withBase("/audio/index.json"))
    .then((r) => (r.ok ? (r.json() as Promise<AudioIndex>) : null))
    .catch(() => null);
  return indexPromise;
}

const blobUrls = new Map<string, Promise<string>>();

/** Lấy tệp âm thanh thành blob URL: ưu tiên cache, không có thì tải và lưu lại. Lỗi khi offline mà chưa có tệp. */
export function loadClip(key: string): Promise<string> {
  let p = blobUrls.get(key);
  if (!p) {
    p = (async () => {
      const url = audioUrl(key);
      const cache = hasCaches() ? await caches.open(AUDIO_CACHE) : null;
      let res = cache ? await cache.match(url) : undefined;
      if (!res) {
        const net = await fetch(url);
        if (!net.ok) throw new Error(`Không tải được âm thanh (${net.status})`);
        if (cache) await cache.put(url, net.clone());
        res = net;
      }
      return URL.createObjectURL(await res.blob());
    })();
    p.catch(() => blobUrls.delete(key));
    blobUrls.set(key, p);
  }
  return p;
}

export interface PackStatus {
  total: number;
  cached: number;
  bytes: number;
  cachedBytes: number;
}

export async function audioPackStatus(): Promise<PackStatus | null> {
  const index = await fetchAudioIndex();
  if (!index) return null;
  const entries = Object.entries(index.files);
  const bytes = entries.reduce((s, [, b]) => s + b, 0);
  if (!hasCaches()) return { total: entries.length, cached: 0, bytes, cachedBytes: 0 };
  const cache = await caches.open(AUDIO_CACHE);
  const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
  const got = entries.filter(([k]) => have.has(new URL(audioUrl(k), location.href).pathname));
  return { total: entries.length, cached: got.length, bytes, cachedBytes: got.reduce((s, [, b]) => s + b, 0) };
}

/** Tải mọi tệp còn thiếu (6 tệp một lúc) và xóa tệp không còn trong gói. */
export async function downloadAudioPack(onProgress: (done: number, total: number) => void, signal?: AbortSignal): Promise<void> {
  const index = await fetchAudioIndex();
  if (!index || !hasCaches()) throw new Error("Trình duyệt không lưu được gói âm thanh");
  const cache = await caches.open(AUDIO_CACHE);
  const keys = Object.keys(index.files);
  const wanted = new Set(keys.map((k) => new URL(audioUrl(k), location.href).pathname));
  for (const req of await cache.keys()) if (!wanted.has(new URL(req.url).pathname)) await cache.delete(req);
  const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
  const todo = keys.filter((k) => !have.has(new URL(audioUrl(k), location.href).pathname));
  let done = keys.length - todo.length;
  onProgress(done, keys.length);
  let next = 0;
  const worker = async () => {
    while (next < todo.length) {
      if (signal?.aborted) throw new DOMException("Đã dừng", "AbortError");
      const key = todo[next++];
      const res = await fetch(audioUrl(key), { signal });
      if (!res.ok) throw new Error(`Không tải được ${key} (${res.status})`);
      await cache.put(audioUrl(key), res);
      onProgress(++done, keys.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}

export async function clearAudioPack(): Promise<void> {
  if (hasCaches()) await caches.delete(AUDIO_CACHE);
  for (const p of blobUrls.values()) p.then((u) => URL.revokeObjectURL(u)).catch(() => {});
  blobUrls.clear();
}
