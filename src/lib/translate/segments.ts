/**
 * Cách chia bài đọc Part 6, 7 thành câu. Giao diện vẽ theo cách chia này và bản dịch
 * (`content/translations/reading.json`) lấy đúng từng câu làm khóa, nên hai bên luôn khớp.
 */
import { splitSentences } from "@/lib/listening/clip";

/** `mark`: chỗ đánh dấu đứng riêng ([1]-[4] của câu chèn, hoặc chỗ trống là cả câu); `text`: một câu để dịch. */
export interface Segment {
  kind: "text" | "mark";
  text: string;
  /** Số trong ngoặc của chỗ đánh dấu. */
  n?: number;
}

const ONLY_MARK = /^\[(\d)\]\.?$/;
/** Chữ cái viết tắt tên ("— V. Hale") và số thứ tự đầu dòng ("1. ...") không kết thúc câu. */
const NOT_END = /(?:^|— )[A-Z]\.$|^\d+\.$/;

function sentences(text: string): string[] {
  const out: string[] = [];
  for (const s of splitSentences(text)) {
    const last = out.at(-1);
    if (last !== undefined && NOT_END.test(last)) out[out.length - 1] = `${last} ${s}`;
    else out.push(s);
  }
  return out;
}

/**
 * Các dòng của bài đọc, mỗi dòng gồm các câu và chỗ đánh dấu.
 * Part 7: mọi [n] đứng riêng. Part 6: [n] thường nằm trong câu, chỉ đứng riêng khi nó là cả một câu ("[4].").
 */
export function passageLines(text: string, part: 6 | 7): Segment[][] {
  return text.split("\n").map((line) =>
    (part === 7 ? line.split(/(\[\d\])/) : [line])
      .flatMap((piece) => sentences(piece.trim()))
      .filter(Boolean)
      .map((s) => {
        const m = ONLY_MARK.exec(s);
        return m ? { kind: "mark" as const, text: s, n: Number(m[1]) } : { kind: "text" as const, text: s };
      }),
  );
}

export interface ChatMessage {
  who: string;
  time: string;
  body: string;
}

/** Tin nhắn dạng "Tên [giờ]\nnội dung", các tin cách nhau một dòng trống. */
export function chatMessages(text: string): ChatMessage[] {
  return text.split(/\n\s*\n/).map((m) => {
    const [head, ...rest] = m.split("\n");
    const at = /^(.*?) \[(.+)\]$/.exec(head);
    return at ? { who: at[1], time: at[2], body: rest.join("\n") } : { who: "", time: "", body: m };
  });
}

/** Bài trình bày dạng tin nhắn qua lại. */
export const isChat = (item: { format: string }, passage: { kind: string }) => item.format === "chuoi" || passage.kind === "Tin nhắn";
