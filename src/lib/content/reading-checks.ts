// Kiểm tra chất lượng bộ đọc Part 7 (chạy trong CI và trong test).
import { duplicates, type ContentIssue } from "./checks";
import type { Group, Part7Item } from "./schema";

const PASSAGES: Record<Part7Item["format"], number> = { don: 1, chuoi: 1, kep: 2, ba: 3 };
const norm = (s: string) => s.trim().toLowerCase();

export function part7Issues(items: Part7Item[], groups: Group[]): ContentIssue[] {
  const file = "reading/part7.json";
  const out: ContentIssue[] = [];
  const groupIds = new Set(groups.map((g) => g.id));
  for (const d of duplicates(items, (p) => p.id)) out.push({ file, where: d, message: "mã bị trùng" });
  for (const p of items) {
    const at = (m: string) => out.push({ file, where: p.id, message: m });
    if (!p.id.startsWith(`p7-${p.group}-`)) at(`mã phải có dạng p7-${p.group}-...`);
    if (!groupIds.has(p.group)) at(`chủ đề "${p.group}" không có trong vocab/groups.json`);
    if (p.passages.length !== PASSAGES[p.format]) at(`dạng "${p.format}" cần ${PASSAGES[p.format]} bài đọc`);
    if ((p.format === "kep" || p.format === "ba") && p.questions.length !== 5) at("bài ghép cần đúng 5 câu hỏi");
    if (p.format === "chuoi" && !/\[\d{1,2}:\d{2} [AP]\.M\.\]/.test(p.passages[0].text)) at("chuỗi tin nhắn cần ghi giờ dạng [9:12 A.M.]");
    p.questions.forEach((q, i) => {
      const w = `${p.id} câu ${i + 1}`;
      if (new Set(q.options.map(norm)).size !== 4) out.push({ file, where: w, message: "có phương án trùng nhau" });
      if (q.why.length < 8) out.push({ file, where: w, message: "lời giải quá ngắn" });
      if (q.skill === "lien-ket" && PASSAGES[p.format] < 2) out.push({ file, where: w, message: "câu liên kết chỉ dùng cho bài ghép" });
      if (q.skill === "chen-cau") {
        if (!q.ordered || q.options.join() !== "[1],[2],[3],[4]") out.push({ file, where: w, message: "câu chèn câu cần phương án [1]-[4] giữ nguyên thứ tự (ordered)" });
        if (!p.passages.some((x) => x.text.includes("[4]"))) out.push({ file, where: w, message: "bài đọc thiếu các vị trí [1]-[4]" });
      }
    });
  }
  return out;
}
