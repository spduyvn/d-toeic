import { countSyllables, stressedSyllable } from "@/lib/pronunciation/ipa";
import type { ContentIssue } from "./checks";
import type { Group, Word } from "./schema";

export const slug = (w: string) => w.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const IPA = /^\/[ˈˌa-zæɑɒɔəɚɛɪʊʌɝɜðθʃʒŋɡ ːˈˌ().\-]+\/$/;
/** Từ một âm tiết được phép có dấu trọng âm (đã duyệt tay). */
const MONO_WITH_STRESS = new Set(["choir"]);
export const MIN_WORDS_PER_TOPIC = 6;

/**
 * Vị trí của từ cần học trong câu (kể cả dạng chia: approve → approved). Tìm đúng từ trước,
 * không có thì mới lùi về gốc từ; luôn bắt đầu ở ranh giới từ để "car" không khớp "carries".
 */
export function findWordInSentence(word: string, sentence: string): RegExp | null {
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const exact = new RegExp(`\\b${esc(word)}[\\w-]*`, "i");
  if (exact.test(sentence)) return exact;
  const stem = new RegExp(`\\b${esc(word.slice(0, Math.max(3, word.length - 2)))}[\\w-]*`, "i");
  return stem.test(sentence) ? stem : null;
}

/** Câu ví dụ có chứa từ (kể cả dạng chia) để sinh câu điền từ. */
export const exampleHasWord = (word: string, sentence: string) => findWordInSentence(word, sentence) !== null;

const containsPhrase = (word: string, text: string) => new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(text);

/** Kiểm tra chất lượng toàn bộ kho từ. `file` của mỗi từ lấy từ `fileOf`. */
export function vocabIssues(groups: Group[], words: Word[], fileOf: (w: Word) => string): ContentIssue[] {
  const out: ContentIssue[] = [];
  const add = (w: Word, message: string) => out.push({ file: fileOf(w), where: w.id, message });

  const topics = new Map(groups.flatMap((g) => g.topics.map((t) => [t.id, g.id] as const)));
  const topicIds = groups.flatMap((g) => g.topics.map((t) => t.id));
  if (new Set(topicIds).size !== topicIds.length) out.push({ file: "groups.json", where: "topics", message: "mã chủ đề bị trùng" });

  const ids = new Set<string>();
  const meanings = new Map<string, string>();
  const sentences = new Map<string, string>();

  for (const w of words) {
    if (ids.has(w.id)) add(w, "mã từ bị trùng");
    ids.add(w.id);
    if (w.id !== slug(w.word)) add(w, `mã phải là "${slug(w.word)}"`);
    if (!topics.has(w.topic)) add(w, `chủ đề không có: ${w.topic}`);

    if (!IPA.test(w.ipa)) add(w, `IPA sai dạng: ${w.ipa}`);
    else {
      const n = countSyllables(w.ipa);
      if (n > 1 && stressedSyllable(w.ipa) === null) add(w, `IPA thiếu dấu trọng âm (${n} âm tiết): ${w.ipa}`);
      if (n === 1 && /[ˈˌ]/.test(w.ipa) && !MONO_WITH_STRESS.has(w.id)) add(w, `từ một âm tiết không cần dấu trọng âm: ${w.ipa}`);
      // Từ nhiều chữ cái mà IPA chỉ ra 1 âm tiết thường là thiếu nguyên âm
      const vowelGroups = (w.word.toLowerCase().replace(/e\b/g, "").match(/[aeiouy]+/g) ?? []).length;
      if (n === 1 && vowelGroups >= 3) add(w, `IPA có vẻ thiếu âm tiết (${vowelGroups} cụm nguyên âm trong chữ viết): ${w.ipa}`);
    }

    if (/(^| )(the|of|and|to|is|are|with|for)( |$)/i.test(w.vi)) add(w, `nghĩa có vẻ là tiếng Anh: ${w.vi}`);
    const vi = w.vi.toLowerCase();
    if (meanings.has(vi)) add(w, `trùng nghĩa với "${meanings.get(vi)}": ${w.vi} (câu hỏi ngược sẽ có hai đáp án đúng)`);
    meanings.set(vi, w.id);

    for (const s of [w.example, w.example2].filter((x): x is string => !!x)) {
      if (!/^[A-Z"]/.test(s)) add(w, `ví dụ phải viết hoa đầu câu: ${s}`);
      if (!/[.?!]"?$/.test(s)) add(w, `ví dụ thiếu dấu kết câu: ${s}`);
      const n = s.split(/\s+/).length;
      if (n < 4 || n > 16) add(w, `ví dụ dài ${n} từ, cần 4-16: ${s}`);
      const key = s.toLowerCase();
      if (sentences.has(key)) add(w, `ví dụ trùng với của "${sentences.get(key)}": ${s}`);
      sentences.set(key, w.id);
    }
    const re = findWordInSentence(w.word, w.example);
    if (!re) add(w, "ví dụ không chứa từ cần học (không tạo được câu điền từ)");
    else if (w.example.replace(re, "_____").toLowerCase().includes(w.word.toLowerCase())) add(w, "câu điền từ vẫn lộ đáp án (từ xuất hiện hai lần trong ví dụ)");
    if (w.example2 && !exampleHasWord(w.word, w.example2)) add(w, "ví dụ 2 không chứa từ cần học");

    for (const c of w.coll ?? []) if (!containsPhrase(w.word, c)) add(w, `cụm đi kèm không chứa từ: ${c}`);
    for (const f of w.family ?? []) if (f.form.toLowerCase() === w.word.toLowerCase()) add(w, `họ từ chứa chính từ: ${f.form}`);
    const self = w.word.toLowerCase();
    if ([...(w.syn ?? []), ...(w.ant ?? [])].some((s) => s.toLowerCase() === self)) add(w, "đồng nghĩa/trái nghĩa chứa chính từ");
    const both = (w.syn ?? []).filter((s) => (w.ant ?? []).includes(s));
    if (both.length) add(w, `vừa đồng nghĩa vừa trái nghĩa: ${both.join(", ")}`);
  }

  const per = new Map<string, number>();
  for (const w of words) per.set(w.topic, (per.get(w.topic) ?? 0) + 1);
  for (const t of topicIds) {
    const n = per.get(t) ?? 0;
    if (n < MIN_WORDS_PER_TOPIC) out.push({ file: "groups.json", where: t, message: `chủ đề chỉ có ${n} từ, cần ít nhất ${MIN_WORDS_PER_TOPIC}` });
  }
  return out;
}
