// Kiểm tra chất lượng xuyên suốt các bộ câu trắc nghiệm: lời giải tiếng Việt, đáp án đúng không lộ
// vì dài nhất, không trùng câu giữa các bộ, không có ký tự lỗi mã hóa.
import type { ContentIssue } from "./checks";

export interface QualityItem {
  /** Bộ câu, vd "part7" */
  set: string;
  file: string;
  where: string;
  q?: string;
  options: string[];
  answer: number;
  why: string;
}

const VI = /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i;
/** Lời giải phải có tiếng Việt ngoài phần trích trong ngoặc kép (câu trích có thể chứa "é" như "résumé"). */
export const hasVietnamese = (s: string) => VI.test(s.replace(/"[^"]*"/g, ""));

/** Đáp án đúng dài nhất hẳn (không hòa) trong một câu. */
export const correctIsLongest = (options: string[], answer: number) => {
  const max = Math.max(...options.map((o) => o.length));
  return options[answer].length === max && options.filter((o) => o.length === max).length === 1;
};

/** Ngưỡng: đoán bừa "chọn phương án dài nhất" không được đúng quá 35% (4 phương án ngẫu nhiên là 25%). */
export const LONGEST_LIMIT = 0.35;
export const LONGEST_MIN_ITEMS = 20;

export interface QualityOptions {
  /** Bộ câu mà lời giải chưa phải tiếng Việt / đáp án dài nhất còn quá nhiều: chỉ cảnh báo (đã có kế hoạch sửa). */
  lenient?: ReadonlySet<string>;
}

export function qualityIssues(items: QualityItem[], opts: QualityOptions = {}): ContentIssue[] {
  const out: ContentIssue[] = [];
  const level = (set: string) => (opts.lenient?.has(set) ? { level: "warning" as const } : {});

  const noVi = new Map<string, QualityItem[]>();
  for (const it of items) {
    for (const text of [it.q ?? "", it.why, ...it.options]) {
      if (/\uFFFD|Ã[\u0080-\u00BF]|â€/.test(text)) out.push({ file: it.file, where: it.where, message: `có ký tự lỗi mã hóa: ${text.slice(0, 60)}` });
    }
    if (!hasVietnamese(it.why)) noVi.set(it.set, [...(noVi.get(it.set) ?? []), it]);
  }
  for (const [set, list] of noVi) {
    const sample = list.slice(0, 3).map((x) => x.where).join(", ");
    out.push({ file: list[0].file, where: set, message: `${list.length} lời giải chưa có giải thích tiếng Việt (vd ${sample})`, ...level(set) });
  }

  const bySet = new Map<string, QualityItem[]>();
  for (const it of items) if (it.options.length >= 3) bySet.set(it.set, [...(bySet.get(it.set) ?? []), it]);
  for (const [set, list] of bySet) {
    if (list.length < LONGEST_MIN_ITEMS) continue;
    const rate = list.filter((x) => correctIsLongest(x.options, x.answer)).length / list.length;
    if (rate > LONGEST_LIMIT) {
      out.push({ file: list[0].file, where: set, message: `đáp án đúng là phương án dài nhất ở ${Math.round(rate * 100)}% câu (tối đa ${LONGEST_LIMIT * 100}%): người học đoán được mà không cần hiểu`, ...level(set) });
    }
  }

  const seen = new Map<string, QualityItem>();
  for (const it of items) {
    if (!it.q) continue;
    const key = it.q.trim().toLowerCase();
    const prev = seen.get(key);
    if (prev && prev.set !== it.set) out.push({ file: it.file, where: it.where, message: `câu hỏi trùng với ${prev.set} › ${prev.where}` });
    seen.set(key, it);
  }
  return out;
}
