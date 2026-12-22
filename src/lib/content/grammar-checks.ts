// Kiểm tra chất lượng nội dung ngữ pháp và Part 5/6 (chạy trong CI và trong test).
import { duplicates, type ContentIssue } from "./checks";
import type { GrammarTopic, Group, Part5Item, Part6Item } from "./schema";

export const BLANK = "_____";
/** Số câu Part 5/6 tối thiểu gắn với mỗi chủ điểm (liên kết hai chiều). */
export const MIN_LINKED = 3;

interface Choice {
  q?: string;
  options: string[];
  answer: number;
  why: string;
}

const norm = (s: string) => s.trim().toLowerCase();

/** Lỗi chung của một câu trắc nghiệm: phương án trùng, đáp án ngoài phạm vi, câu thiếu chỗ trống... */
export function choiceIssues(c: Choice): string[] {
  const out: string[] = [];
  if (c.q !== undefined) {
    const n = c.q.split(BLANK).length - 1;
    if (n !== 1) out.push(`câu phải có đúng một chỗ trống "${BLANK}" (đang có ${n})`);
    if (!/[.?!]$/.test(c.q)) out.push("câu phải kết thúc bằng dấu chấm, chấm hỏi hoặc chấm than");
    if (!c.q.startsWith(BLANK) && !/^[A-Z"']/.test(c.q)) out.push("câu phải viết hoa chữ đầu");
    if (c.q.startsWith(BLANK) && c.options.some((o) => !/^[A-Z]/.test(o))) out.push("chỗ trống ở đầu câu thì phương án phải viết hoa");
  }
  if (new Set(c.options.map(norm)).size !== c.options.length) out.push("có phương án trùng nhau");
  if (c.answer >= c.options.length) out.push("đáp án nằm ngoài các phương án");
  if (c.why.length < 8) out.push("lời giải quá ngắn");
  return out;
}

/** Số chỗ trống [n] trong đoạn Part 6 phải khớp 1..số câu, mỗi chỗ một lần, đúng thứ tự. */
export function part6BlankIssues(p: Part6Item): string[] {
  const found = [...p.text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
  const want = p.blanks.map((_, i) => i + 1);
  return found.join(",") === want.join(",") ? [] : [`chỗ trống trong đoạn là [${found.join(", ")}], cần [${want.join(", ")}]`];
}

export function grammarIssues(topics: GrammarTopic[], part5: Part5Item[], part6: Part6Item[], groups: Group[], fileOf: (t: GrammarTopic) => string): ContentIssue[] {
  const out: ContentIssue[] = [];
  const topicIds = new Set(topics.map((t) => t.id));
  const groupIds = new Set(groups.map((g) => g.id));

  for (const d of duplicates(topics, (t) => t.id)) out.push({ file: "grammar/", where: d, message: "mã chủ điểm bị trùng" });
  [...topics]
    .sort((a, b) => a.order - b.order)
    .forEach((t, i) => {
      if (t.order !== i + 1) out.push({ file: fileOf(t), where: t.id, message: `thứ tự phải là ${i + 1}` });
    });

  const exIds = topics.flatMap((t) => t.exercises.map((e) => e.id));
  for (const d of duplicates(exIds, (x) => x)) out.push({ file: "grammar/", where: d, message: "mã bài tập bị trùng" });

  for (const t of topics) {
    const file = fileOf(t);
    if (`${t.id}.json` !== file.split("/").pop()) out.push({ file, where: t.id, message: "tên tệp phải là <mã chủ điểm>.json" });
    for (const m of t.mistakes) if (norm(m.wrong) === norm(m.right)) out.push({ file, where: `${t.id} › lỗi`, message: `câu sai và câu đúng giống nhau: ${m.wrong}` });
    for (const d of duplicates(t.exercises, (e) => e.q)) out.push({ file, where: t.id, message: `bài tập trùng câu: ${d}` });
    for (const e of t.exercises) {
      if (!e.id.startsWith(`${t.id}-`)) out.push({ file, where: e.id, message: `mã bài tập phải bắt đầu bằng "${t.id}-"` });
      for (const m of choiceIssues(e)) out.push({ file, where: e.id, message: m });
    }
  }

  const checkTopics = (file: string, where: string, ts: string[]) => {
    for (const id of ts) if (!topicIds.has(id)) out.push({ file, where, message: `chủ điểm "${id}" không tồn tại` });
    if (new Set(ts).size !== ts.length) out.push({ file, where, message: "nhãn chủ điểm bị lặp" });
  };

  const f5 = "reading/part5.json";
  for (const d of duplicates(part5, (p) => p.id)) out.push({ file: f5, where: d, message: "mã câu bị trùng" });
  for (const d of duplicates(part5, (p) => p.q)) out.push({ file: f5, where: d, message: "câu bị trùng" });
  for (const p of part5) {
    if (!groupIds.has(p.group)) out.push({ file: f5, where: p.id, message: `nhóm "${p.group}" không tồn tại` });
    checkTopics(f5, p.id, p.topics);
    for (const m of choiceIssues(p)) out.push({ file: f5, where: p.id, message: m });
  }

  const f6 = "reading/part6.json";
  for (const d of duplicates(part6, (p) => p.id)) out.push({ file: f6, where: d, message: "mã đoạn bị trùng" });
  for (const p of part6) {
    if (!groupIds.has(p.group)) out.push({ file: f6, where: p.id, message: `nhóm "${p.group}" không tồn tại` });
    for (const m of part6BlankIssues(p)) out.push({ file: f6, where: p.id, message: m });
    p.blanks.forEach((b, i) => {
      const where = `${p.id} [${i + 1}]`;
      checkTopics(f6, where, b.topics);
      for (const m of choiceIssues(b)) out.push({ file: f6, where, message: m });
    });
  }

  // Liên kết hai chiều: mỗi chủ điểm phải có câu Part 5/6 để luyện và để câu sai trỏ về.
  const linked = new Map<string, number>();
  for (const id of [...part5.flatMap((p) => p.topics), ...part6.flatMap((p) => p.blanks.flatMap((b) => b.topics))]) linked.set(id, (linked.get(id) ?? 0) + 1);
  for (const t of topics) {
    const n = linked.get(t.id) ?? 0;
    if (n < MIN_LINKED) out.push({ file: fileOf(t), where: t.id, message: `chỉ có ${n} câu Part 5/6 gắn chủ điểm này (cần ít nhất ${MIN_LINKED})` });
  }
  return out;
}
