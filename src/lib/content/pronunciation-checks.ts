// Kiểm tra cặp âm dễ nhầm (content/pronunciation/pairs.json).
import { duplicates, type ContentIssue } from "./checks";
import type { PairGroup } from "./schema";

const FILE = "pronunciation/pairs.json";

export function pairIssues(groups: PairGroup[]): ContentIssue[] {
  const out: ContentIssue[] = [];
  for (const d of duplicates(groups, (g) => g.id)) out.push({ file: FILE, where: d, message: "mã nhóm bị trùng" });
  for (const g of groups) {
    g.pairs.forEach(([a, b], i) => {
      const where = `${g.id} › cặp ${i + 1}`;
      for (const w of [a, b]) if (!/^[a-z]+$/.test(w.word)) out.push({ file: FILE, where, message: `từ phải là một từ viết thường: ${w.word}` });
      if (a.word === b.word) out.push({ file: FILE, where, message: "hai từ trong cặp giống nhau" });
      if (a.ipa === b.ipa) out.push({ file: FILE, where, message: `hai từ có cùng IPA ${a.ipa}: nghe không phân biệt được` });
    });
    for (const d of duplicates(g.pairs, ([a, b]) => [a.word, b.word].sort().join("/"))) out.push({ file: FILE, where: g.id, message: `cặp lặp lại: ${d}` });
  }
  return out;
}
