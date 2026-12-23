// Kiểm tra bản dịch và từ điển: câu nào hiện cho người học cũng phải dịch được và chạm từ nào cũng tra được.
import { tokenize, type Dictionary } from "@/lib/dictionary/lookup";
import { slotNumbers } from "@/lib/translate/mask";
import type { ContentIssue } from "./checks";

const MAX = 20;
const VI = /[à-ỹđ]/i;

function capped(file: string, list: { where: string; message: string }[], what: string): ContentIssue[] {
  const out: ContentIssue[] = list.slice(0, MAX).map((x) => ({ file, ...x }));
  if (list.length > MAX) out.push({ file, where: "…", message: `và ${list.length - MAX} ${what} khác` });
  return out;
}

/** Dòng chỉ có tên riêng, số hoặc ký hiệu (chữ ký cuối thư, phương án "[1]"): không cần dịch. */
function onlyNames(text: string, names: ReadonlySet<string>): boolean {
  const words = tokenize(text).filter((t) => t.word).map((t) => t.text);
  const known = (w: string) => /^(Mr|Mrs|Ms|Dr)$/.test(w) || names.has(w.toLowerCase().replace(/['’]s$/, ""));
  // Họ trùng với từ thường (Helen Park): tên đứng trước là tên người thì cả hai chữ là tên.
  return words.every(known) || (words.length === 2 && known(words[0]) && words.every((w) => /^[A-Z]/.test(w)));
}

/** Ngoặc vuông trong bản dịch đánh dấu nghĩa của đáp án (xem `translate/mask.ts`): phải khớp với chỗ trống của câu. */
function slotError(en: string, v: string): string | undefined {
  const blanks = slotNumbers(en);
  if (blanks.length) return slotNumbers(v).join() === blanks.join() ? undefined : "các chỗ trống [1:...] không khớp với câu tiếng Anh";
  if (!/[[\]]/.test(v)) return undefined;
  if (!en.includes("_____")) return "có ngoặc vuông nhưng câu không có chỗ trống";
  return /^[^[\]]*(\[[^[\]:]+\][^[\]]*)+$/.test(v) ? undefined : "ngoặc vuông viết sai";
}

/** `texts`: mọi câu tiếng Anh của bộ nội dung mà bản dịch phải phủ. */
export function translationIssues(file: string, texts: Iterable<string>, vi: Record<string, string>, names: ReadonlySet<string> = new Set()): ContentIssue[] {
  const need = new Set(texts);
  const bad: { where: string; message: string }[] = [];
  for (const t of need) if (!Object.hasOwn(vi, t) && !onlyNames(t, names)) bad.push({ where: t, message: "chưa có bản dịch" });
  for (const [en, v] of Object.entries(vi)) {
    if (!need.has(en)) bad.push({ where: en, message: "câu không còn trong nội dung, xóa bản dịch" });
    else if (v !== v.trim() || !v) bad.push({ where: en, message: "bản dịch trống hoặc thừa khoảng trắng" });
    else if (v === en) bad.push({ where: en, message: "bản dịch giống hệt câu tiếng Anh" });
    else if (en.split(" ").length > 5 && !VI.test(v)) bad.push({ where: en, message: "bản dịch không có dấu tiếng Việt" });
    const slot = slotError(en, v);
    if (slot) bad.push({ where: en, message: slot });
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
