// Kiểm tra bản dịch và từ điển: câu nào hiện cho người học cũng phải dịch được và chạm từ nào cũng tra được.
import { tokenize, type Dictionary } from "@/lib/dictionary/lookup";
import type { ContentIssue } from "./checks";

const MAX = 20;
const VI = /[à-ỹđ]/i;

function capped(file: string, list: { where: string; message: string }[], what: string): ContentIssue[] {
  const out: ContentIssue[] = list.slice(0, MAX).map((x) => ({ file, ...x }));
  if (list.length > MAX) out.push({ file, where: "…", message: `và ${list.length - MAX} ${what} khác` });
  return out;
}

/** `texts`: mọi câu tiếng Anh của bộ nội dung mà bản dịch phải phủ. */
export function translationIssues(file: string, texts: Iterable<string>, vi: Record<string, string>): ContentIssue[] {
  const need = new Set(texts);
  const bad: { where: string; message: string }[] = [];
  for (const t of need) if (!Object.hasOwn(vi, t)) bad.push({ where: t, message: "chưa có bản dịch" });
  for (const [en, v] of Object.entries(vi)) {
    if (!need.has(en)) bad.push({ where: en, message: "câu không còn trong nội dung, xóa bản dịch" });
    else if (v !== v.trim() || !v) bad.push({ where: en, message: "bản dịch trống hoặc thừa khoảng trắng" });
    else if (v === en) bad.push({ where: en, message: "bản dịch giống hệt câu tiếng Anh" });
    else if (en.split(" ").length > 5 && !VI.test(v)) bad.push({ where: en, message: "bản dịch không có dấu tiếng Việt" });
  }
  return capped(file, bad, "câu");
}

/** Mọi từ trong các câu phải tra được (hoặc là tên riêng đã khai báo). */
export function dictionaryIssues(texts: Iterable<string>, dict: Dictionary): ContentIssue[] {
  const missing = new Map<string, string>();
  for (const text of new Set(texts)) {
    const tokens = tokenize(text);
    tokens.forEach((t, i) => {
      if (!t.word || missing.has(t.text)) return;
      const r = dict.lookup(tokens, i);
      if (!r.name && !r.word) missing.set(t.text, text);
    });
  }
  return capped("dictionary.json", [...missing].map(([where, text]) => ({ where, message: `chưa tra được, gặp trong "${text}"` })), "từ");
}
