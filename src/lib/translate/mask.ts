/**
 * Bản dịch của câu có chỗ trống đặt nghĩa của đáp án trong ngoặc vuông: "Hãy thử [một cái khác]." hoặc, ở Part 6
 * có nhiều chỗ trống, "Máy sẽ được [1:thay] vào thứ Sáu.". Chưa trả lời thì phần trong ngoặc hiện thành chỗ trống,
 * nhờ vậy xem dịch lúc nào cũng được mà không lộ đáp án.
 */
export interface ViPart {
  text: string;
  /** Nghĩa của đáp án đã mở. */
  answer?: boolean;
  /** Chỗ trống chưa mở. */
  gap?: boolean;
}

const SLOT = /\[(?:(\d):)?([^\]]+)\]/g;

/** `open(n)`: chỗ trống thứ n đã trả lời chưa (câu một chỗ trống: n = 1). */
export function viParts(vi: string, open: (n: number) => boolean): ViPart[] {
  const out: ViPart[] = [];
  let at = 0;
  for (const m of vi.matchAll(SLOT)) {
    // "[1], [2], [3]" trong câu hỏi chèn câu là tên vị trí, không phải chỗ trống.
    if (/^\d$/.test(m[2])) continue;
    if (m.index > at) out.push({ text: vi.slice(at, m.index) });
    out.push(open(Number(m[1] ?? 1)) ? { text: m[2], answer: true } : { text: "_____", gap: true });
    at = m.index + m[0].length;
  }
  if (at < vi.length) out.push({ text: vi.slice(at) });
  return out;
}

/** Số thứ tự các chỗ trống có trong một câu Part 6 hoặc bản dịch của nó. */
export const slotNumbers = (text: string) => [...text.matchAll(/\[(\d)(?::[^\]]+)?\]/g)].map((m) => Number(m[1])).sort();
