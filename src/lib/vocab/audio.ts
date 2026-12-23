/** Âm thanh dựng sẵn của kho từ: mỗi từ và câu ví dụ đầu của nó. Phần còn lại đọc bằng giọng của thiết bị. */
import type { Word } from "@/lib/content/schema";
import { clip, cyrb53, type Clip } from "@/lib/listening/clip";

/** Từ lẻ luôn do một giọng Mỹ đọc, khớp phiên âm hiện trên thẻ. */
export const wordClip = (word: string): Clip => clip("us-f1", word);

/** Câu ví dụ chia đều cho giọng nữ và giọng nam, cố định theo chữ của câu. */
export const exampleClip = (text: string): Clip => clip(cyrb53(text).charCodeAt(0) % 2 ? "us-m1" : "us-f1", text);

export function vocabClips(words: Word[]): Clip[] {
  const map = new Map<string, Clip>();
  for (const w of words) for (const c of [wordClip(w.word), exampleClip(w.example)]) map.set(c.key, c);
  return [...map.values()];
}
