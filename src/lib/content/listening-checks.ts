// Kiểm tra chất lượng nội dung nghe và độ phủ của gói âm thanh (chạy trong CI và trong test).
import type { Clip } from "@/lib/listening/clip";
import { duplicates, type ContentIssue } from "./checks";
import type { AudioIndex, Part1Item, Part2Item, Part3Item, Part4Item, TalkQuestion } from "./schema";

const norm = (s: string) => s.trim().toLowerCase();
const dupOptions = (list: string[]) => new Set(list.map(norm)).size !== list.length;

function questionIssues(file: string, where: string, qs: TalkQuestion[]): ContentIssue[] {
  const out: ContentIssue[] = [];
  qs.forEach((q, i) => {
    if (dupOptions(q.options)) out.push({ file, where: `${where} câu ${i + 1}`, message: "có phương án trùng nhau" });
    if (q.why.length < 8) out.push({ file, where: `${where} câu ${i + 1}`, message: "lời giải quá ngắn" });
  });
  return out;
}

export interface ListeningContent {
  part1: Part1Item[];
  part2: Part2Item[];
  part3: Part3Item[];
  part4: Part4Item[];
}

export function listeningIssues(c: ListeningContent): ContentIssue[] {
  const out: ContentIssue[] = [];
  const F1 = "listening/part1.json";
  const F2 = "listening/part2.json";
  const F3 = "listening/part3.json";
  const F4 = "listening/part4.json";

  for (const d of duplicates(c.part1, (p) => p.id)) out.push({ file: F1, where: d, message: "mã bị trùng" });
  for (const d of duplicates(c.part1, (p) => p.scene)) out.push({ file: F1, where: d, message: "ảnh dùng cho hai câu" });
  for (const p of c.part1) {
    if (!p.id.startsWith("p1-")) out.push({ file: F1, where: p.id, message: 'mã phải bắt đầu bằng "p1-"' });
    if (dupOptions(p.statements)) out.push({ file: F1, where: p.id, message: "có câu mô tả trùng nhau" });
  }

  for (const d of duplicates(c.part2, (p) => p.id)) out.push({ file: F2, where: d, message: "mã bị trùng" });
  for (const p of c.part2) {
    if (!p.id.startsWith("p2-")) out.push({ file: F2, where: p.id, message: 'mã phải bắt đầu bằng "p2-"' });
    if (dupOptions(p.responses)) out.push({ file: F2, where: p.id, message: "có lời đáp trùng nhau" });
    if (p.voiceQ === p.voiceA) out.push({ file: F2, where: p.id, message: "câu hỏi và lời đáp phải khác giọng" });
  }

  for (const d of duplicates(c.part3, (p) => p.id)) out.push({ file: F3, where: d, message: "mã bị trùng" });
  for (const p of c.part3) {
    if (!p.id.startsWith("p3-")) out.push({ file: F3, where: p.id, message: 'mã phải bắt đầu bằng "p3-"' });
    const names = Object.keys(p.speakers);
    if (names.length < 2) out.push({ file: F3, where: p.id, message: "hội thoại cần ít nhất hai người nói" });
    if (new Set(Object.values(p.speakers)).size !== names.length) out.push({ file: F3, where: p.id, message: "hai người nói dùng chung một giọng" });
    const used = new Set(p.turns.map((t) => t.speaker));
    for (const t of used) if (!names.includes(t)) out.push({ file: F3, where: p.id, message: `người nói "${t}" chưa khai báo giọng trong speakers` });
    for (const n of names) if (!used.has(n)) out.push({ file: F3, where: p.id, message: `"${n}" khai báo nhưng không nói câu nào` });
    out.push(...questionIssues(F3, p.id, p.questions));
  }

  for (const d of duplicates(c.part4, (p) => p.id)) out.push({ file: F4, where: d, message: "mã bị trùng" });
  for (const p of c.part4) {
    if (!p.id.startsWith("p4-")) out.push({ file: F4, where: p.id, message: 'mã phải bắt đầu bằng "p4-"' });
    out.push(...questionIssues(F4, p.id, p.questions));
  }
  return out;
}

/**
 * Gói âm thanh phải có đủ tệp cho mọi câu hiện có. Thiếu tệp nghĩa là sửa chữ mà quên dựng lại:
 * chạy `npm run audio`. `exists` kiểm tra tệp có thật trên đĩa.
 */
export function audioIssues(clips: Clip[], index: AudioIndex | undefined, exists: (key: string) => boolean): ContentIssue[] {
  const file = "public/audio/index.json";
  if (!index) return [{ file, where: "(gốc)", message: "chưa có gói âm thanh, chạy npm run audio" }];
  const out: ContentIssue[] = [];
  const missing = clips.filter((c) => !index.files[c.key] || !exists(c.key));
  for (const c of missing.slice(0, 20)) out.push({ file, where: c.key, message: `thiếu âm thanh cho "${c.text}" (${c.voice}); chạy npm run audio` });
  if (missing.length > 20) out.push({ file, where: "…", message: `và ${missing.length - 20} câu khác thiếu âm thanh` });
  return out;
}
