/** Chấm chép chính tả: so từng từ sau khi chuẩn hóa, chấp nhận lỗi gõ nhỏ ở từ dài. */

const CONTRACTIONS: Record<string, string> = {
  "can't": "cannot",
  "won't": "will not",
  "shan't": "shall not",
  "i'm": "i am",
  "let's": "let us",
  "it's": "it is",
  "that's": "that is",
  "there's": "there is",
  "what's": "what is",
  "who's": "who is",
  "where's": "where is",
  "he's": "he is",
  "she's": "she is",
};

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/** Số 0-999 thành chữ (để "50" khớp "fifty"); số lớn hơn giữ nguyên. */
export function numberWords(n: number): string[] {
  if (!Number.isInteger(n) || n < 0 || n > 999) return [String(n)];
  if (n < 20) return [ONES[n]];
  if (n < 100) return n % 10 ? [TENS[Math.floor(n / 10)], ONES[n % 10]] : [TENS[n / 10]];
  const rest = n % 100;
  return [ONES[Math.floor(n / 100)], "hundred", ...(rest ? ["and", ...numberWords(rest)] : [])];
}

/** Chuẩn hóa thành danh sách từ: chữ thường, bỏ dấu câu, mở dạng viết tắt, số thành chữ, tách gạch nối. */
export function normalizeWords(text: string): string[] {
  const out: string[] = [];
  const raw = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”]/g, '"')
    .split(/[\s\-–—/]+/);
  for (let w of raw) {
    w = w.replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, "").replace(/[^a-z0-9']/g, "");
    if (!w) continue;
    if (CONTRACTIONS[w]) {
      out.push(...CONTRACTIONS[w].split(" "));
      continue;
    }
    const m = w.match(/^([a-z]+)('re|'ve|'ll|n't)$/);
    if (m) {
      const tail = { "'re": "are", "'ve": "have", "'ll": "will", "n't": "not" }[m[2]]!;
      out.push(m[1] === "ca" ? "can" : m[1], tail);
      continue;
    }
    if (/^\d+$/.test(w)) {
      out.push(...numberWords(Number(w)));
      continue;
    }
    out.push(w.replace(/'/g, ""));
  }
  // "can not" và "cannot" coi như một.
  const merged: string[] = [];
  for (const w of out) {
    if (w === "not" && merged[merged.length - 1] === "can") merged[merged.length - 1] = "cannot";
    else merged.push(w);
  }
  return merged;
}

/** Khoảng cách Levenshtein, dừng sớm khi vượt `max`. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Hai từ có được coi là khớp không: giống hệt, hoặc lệch một chữ khi từ đáp án dài từ 5 chữ cái. */
function wordMatch(target: string, typed: string): "ok" | "typo" | null {
  if (target === typed) return "ok";
  if (target.length >= 5 && editDistance(target, typed, 1) <= 1) return "typo";
  return null;
}

export type WordMark = { word: string; status: "ok" | "typo" | "missing"; typed?: string };

export interface DictationResult {
  /** Từng từ của câu đúng và trạng thái. */
  marks: WordMark[];
  /** Từ người học gõ thừa. */
  extra: string[];
  /** Tỉ lệ từ đúng (cả lỗi gõ nhỏ) trên số từ của câu, 0-1. */
  score: number;
  /** Đúng hết: không thiếu, không thừa (lỗi gõ nhỏ vẫn tính đúng). */
  correct: boolean;
}

/** Gióng hàng câu gõ với câu đúng theo dãy con chung dài nhất (cho phép lỗi gõ nhỏ). */
export function gradeDictation(answer: string, typed: string): DictationResult {
  const t = normalizeWords(answer);
  const u = normalizeWords(typed);
  const n = t.length;
  const m = u.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i][j] = wordMatch(t[i], u[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const marks: WordMark[] = [];
  const extra: string[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const hit = wordMatch(t[i], u[j]);
    if (hit && dp[i][j] === dp[i + 1][j + 1] + 1) {
      marks.push(hit === "ok" ? { word: t[i], status: "ok" } : { word: t[i], status: "typo", typed: u[j] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      marks.push({ word: t[i], status: "missing" });
      i += 1;
    } else {
      extra.push(u[j]);
      j += 1;
    }
  }
  while (i < n) marks.push({ word: t[i++], status: "missing" });
  while (j < m) extra.push(u[j++]);
  const good = marks.filter((x) => x.status !== "missing").length;
  return { marks, extra, score: n ? good / n : 1, correct: good === n && extra.length === 0 };
}
