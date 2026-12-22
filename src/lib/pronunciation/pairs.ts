/** Cặp âm dễ nhầm với người Việt (content/pronunciation/pairs.json) và âm thanh dựng sẵn của từng từ. */
import pairsJson from "@content/pronunciation/pairs.json";
import type { PairGroup, PairWord } from "@/lib/content/schema";
import { clip, type Clip } from "@/lib/listening/clip";
import type { VoiceId } from "@/lib/listening/voices";

// Dữ liệu đã được validate-content kiểm tra trong CI, nên ở đây chỉ ép kiểu.
export const PAIR_GROUPS = pairsJson as unknown as PairGroup[];

/** Mỗi từ trong cặp được đọc bằng hai giọng (nữ, nam) để người học không chỉ quen một giọng. */
export const PAIR_VOICES: VoiceId[] = ["us-f1", "us-m1"];

/** Từ đọc riêng lẻ: thêm dấu chấm để giọng đọc hạ giọng tự nhiên như khi đọc từ trong từ điển. */
export const pairClip = (w: PairWord, voice: VoiceId): Clip => clip(voice, `${w.word}.`);

export function pairClips(): Clip[] {
  const map = new Map<string, Clip>();
  for (const g of PAIR_GROUPS) for (const pair of g.pairs) for (const w of pair) for (const v of PAIR_VOICES) {
    const c = pairClip(w, v);
    map.set(c.key, c);
  }
  return [...map.values()];
}
