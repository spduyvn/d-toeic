/** Đơn vị âm thanh nhỏ nhất: một câu do một giọng đọc. Mã tệp tính từ giọng và chữ nên đổi chữ là đổi tệp. */
import { VOICES, type VoiceId } from "./voices";

export interface Clip {
  /** Tên tệp public/audio/<key>.mp3. */
  key: string;
  voice: VoiceId;
  text: string;
}

/** Băm cyrb53 (53 bit) ra chuỗi base36; chạy giống nhau ở Node (lúc dựng) và trình duyệt (lúc phát). */
export function cyrb53(text: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export const clipKey = (voice: VoiceId, text: string) => cyrb53(`${VOICES[voice].engine}|${text}`);

export const clip = (voice: VoiceId, text: string): Clip => ({ key: clipKey(voice, text), voice, text });

const ABBR = /\b(?:Mr|Mrs|Ms|Dr|St|Mt|No|vs|e\.g|i\.e|a\.m|p\.m)\.$/i;

/** Tách đoạn thành câu (để nghe lại từng câu). Không tách sau Mr. Dr. a.m. ... */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  let buf = "";
  const parts = text.split(/(?<=[.!?])\s+/);
  for (const p of parts) {
    buf = buf ? `${buf} ${p}` : p;
    if (!ABBR.test(buf)) {
      out.push(buf);
      buf = "";
    }
  }
  if (buf) out.push(buf);
  return out;
}
