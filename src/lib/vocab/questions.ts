/**
 * Sinh câu hỏi trắc nghiệm từ vựng (chuyển và dọn từ Quizzuy). Bảy kiểu: nghĩa, ngược, điền từ,
 * nghe, họ từ, đồng nghĩa, cụm đi kèm. Hàm thuần, nhận rng để tái lập được.
 */
import type { Word } from "@/lib/content/schema";
import { pickOne, shuffle } from "@/lib/random";
import { findWordInSentence } from "@/lib/content/vocab-checks";
import { topicOf } from "./data";

export const QUESTION_KINDS = ["meaning", "reverse", "cloze", "listen", "family", "synonym", "collocation"] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];
export const BASIC_KINDS: QuestionKind[] = ["meaning", "reverse", "cloze", "listen"];
export const DEEP_KINDS: QuestionKind[] = ["family", "synonym", "collocation"];

export const KIND_LABELS: Record<QuestionKind, string> = {
  meaning: "Nghĩa",
  reverse: "Từ",
  cloze: "Điền từ",
  listen: "Nghe",
  family: "Họ từ",
  synonym: "Đồng/trái nghĩa",
  collocation: "Cụm từ",
};

export interface VocabQuestion {
  id: string;
  kind: QuestionKind;
  wordId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  /** Lời giải tiếng Việt: vì sao đúng và (nếu có) vì sao các phương án khác sai. */
  explanation: string;
  /** Có giá trị thì phát âm khi hiện câu (câu nghe). */
  speak?: string;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const groupOf = (w: Word) => topicOf(w.topic)?.group.id ?? "";

/** Thay từ (kể cả dạng chia) trong câu bằng chỗ trống; null nếu không có. */
export function makeCloze(word: string, sentence: string): string | null {
  const re = findWordInSentence(word, sentence);
  return re ? sentence.replace(re, "_____") : null;
}

/** Từ gây nhiễu: ưu tiên cùng chủ đề và cùng loại từ, rồi cùng nhóm, rồi tất cả. */
export function pickDistractors(target: Word, pool: Word[], count: number, rng: () => number, text: (w: Word) => string): Word[] {
  const seen = new Set([text(target).toLowerCase()]);
  const g = groupOf(target);
  // Lọc từng tầng khi cần: thường tầng đầu đã đủ, khỏi duyệt cả kho năm lần cho mỗi câu.
  const tiers: ((w: Word) => boolean)[] = [
    (w) => w.topic === target.topic && w.pos === target.pos,
    (w) => w.topic === target.topic,
    (w) => w.pos === target.pos && groupOf(w) === g,
    (w) => groupOf(w) === g,
    () => true,
  ];
  const out: Word[] = [];
  for (const tier of tiers) {
    for (const w of shuffle(pool.filter(tier), rng)) {
      const t = text(w).toLowerCase();
      if (seen.has(t)) continue;
      seen.add(t);
      out.push(w);
      if (out.length >= count) return out;
    }
  }
  return out;
}

function assemble(base: Omit<VocabQuestion, "options" | "correctIndex">, correct: string, wrong: string[], rng: () => number): VocabQuestion {
  const options = shuffle([correct, ...wrong], rng);
  return { ...base, options, correctIndex: options.indexOf(correct) };
}

const normalizePhrase = (s: string) => s.toLowerCase().replace(/\b(a|an|the)\b/g, " ").replace(/\s+/g, " ").trim();

/** Mọi cụm đi kèm có thật trong kho, tính một lần cho mỗi kho. */
const phraseCache = new WeakMap<Word[], Set<string>>();
function knownPhrases(pool: Word[]): Set<string> {
  let set = phraseCache.get(pool);
  if (!set) phraseCache.set(pool, (set = new Set(pool.flatMap((w) => w.coll ?? []).map(normalizePhrase))));
  return set;
}

/** Nhiễu cho câu nâng cao: cùng loại từ nhưng khác chủ đề, ưu tiên khác nhóm (tránh gần nghĩa). */
function farDistractors(target: Word, pool: Word[], count: number, rng: () => number, banned: Set<string>): string[] {
  const samePos = pool.filter((w) => w.pos === target.pos && w.topic !== target.topic && !banned.has(w.word.toLowerCase()));
  const g = groupOf(target);
  const tiers = [samePos.filter((w) => groupOf(w) !== g), samePos];
  const seen = new Set([target.word.toLowerCase()]);
  const out: string[] = [];
  for (const tier of tiers) {
    for (const w of shuffle(tier, rng)) {
      if (seen.has(w.word.toLowerCase())) continue;
      seen.add(w.word.toLowerCase());
      out.push(w.word);
      if (out.length >= count) return out;
    }
  }
  return out;
}

function fixArticle(phrase: string, other: string): string {
  const vowel = /^[aeiou]/i.test(other);
  return phrase.replace(new RegExp(`\\b(a|an)(\\s+)(?=${escapeRe(other)})`, "i"), (_m, _a: string, sp: string) => (vowel ? "an" : "a") + sp);
}

const gloss = (w: Word) => `${w.word} ${w.ipa} (${w.pos}): ${w.vi}`;
const wrongNote = (ws: Word[]) => (ws.length ? ` Các phương án khác: ${ws.map((w) => `${w.word} = ${w.vi}`).join("; ")}.` : "");

function buildFamily(word: Word, rng: () => number): VocabQuestion | null {
  const others = (word.family ?? []).filter((f) => f.pos !== word.pos);
  if (others.length < 2) return null;
  const match = new RegExp(`\\b${escapeRe(word.word)}\\b`, "i");
  if (!match.test(word.example)) return null;
  const blank = word.example.replace(match, "_____");
  const wrong = shuffle(others, rng).slice(0, 3);
  const posVi: Record<string, string> = { n: "danh từ", v: "động từ", adj: "tính từ", adv: "trạng từ" };
  const why = `Chỗ trống cần ${posVi[word.pos] ?? word.pos}: ${word.word}. ${wrong.map((f) => `${f.form} là ${posVi[f.pos] ?? f.pos}`).join(", ")} nên không hợp.`;
  return assemble({ id: `${word.id}:family`, kind: "family", wordId: word.id, prompt: `Chọn dạng từ đúng: ${blank}`, explanation: `${gloss(word)}. ${why}` }, word.word, wrong.map((f) => f.form), rng);
}

function buildSynonym(word: Word, pool: Word[], rng: () => number): VocabQuestion | null {
  const useSyn = Boolean(word.syn?.length);
  const list = useSyn ? word.syn! : (word.ant ?? []);
  if (!list.length) return null;
  const correct = pickOne(list, rng);
  const banned = new Set([...(word.syn ?? []), ...(word.ant ?? [])].map((s) => s.toLowerCase()));
  const wrong = farDistractors(word, pool, 3, rng, banned);
  if (wrong.length < 2) return null;
  const prompt = useSyn ? `Từ nào gần nghĩa nhất với "${word.word}"?` : `Từ nào trái nghĩa với "${word.word}"?`;
  const note = [word.syn?.length ? `đồng nghĩa: ${word.syn.join(", ")}` : "", word.ant?.length ? `trái nghĩa: ${word.ant.join(", ")}` : ""].filter(Boolean).join("; ");
  return assemble({ id: `${word.id}:synonym`, kind: "synonym", wordId: word.id, prompt, explanation: `${gloss(word)}. ${note}. Các phương án còn lại là từ ở chủ đề khác, không cùng nghĩa.` }, correct, wrong, rng);
}

function buildCollocation(word: Word, pool: Word[], rng: () => number): VocabQuestion | null {
  if (!word.coll?.length) return null;
  const correct = pickOne(word.coll, rng);
  const match = new RegExp(`\\b${escapeRe(word.word)}\\b`, "i");
  if (!match.test(correct)) return null;
  const known = knownPhrases(pool);
  const wrong: string[] = [];
  for (const other of farDistractors(word, pool, 8, rng, new Set())) {
    const phrase = fixArticle(correct.replace(match, () => other), other);
    if (known.has(normalizePhrase(phrase))) continue;
    wrong.push(phrase);
    if (wrong.length >= 3) break;
  }
  if (wrong.length < 2) return null;
  return assemble(
    { id: `${word.id}:collocation`, kind: "collocation", wordId: word.id, prompt: "Cụm nào đúng?", explanation: `${gloss(word)}. Cụm đi kèm: ${word.coll.join("; ")}. Các cụm còn lại ghép từ không đi với nhau trong tiếng Anh.` },
    correct,
    wrong,
    rng,
  );
}

export interface BuildOptions {
  /** Có phát âm được không; không thì không sinh câu nghe. */
  canSpeak?: boolean;
}

export function buildQuestion(word: Word, kind: QuestionKind, pool: Word[], rng: () => number = Math.random, opts: BuildOptions = {}): VocabQuestion | null {
  const id = `${word.id}:${kind}`;
  const ex = ` Ví dụ: ${word.example}`;
  switch (kind) {
    case "family":
      return buildFamily(word, rng);
    case "synonym":
      return buildSynonym(word, pool, rng);
    case "collocation":
      return buildCollocation(word, pool, rng);
    case "meaning": {
      const d = pickDistractors(word, pool, 3, rng, (w) => w.vi);
      return assemble({ id, kind, wordId: word.id, prompt: `"${word.word}" nghĩa là gì?`, explanation: `${gloss(word)}.${ex}${wrongNote(d)}` }, word.vi, d.map((w) => w.vi), rng);
    }
    case "reverse": {
      const d = pickDistractors(word, pool, 3, rng, (w) => w.word);
      return assemble({ id, kind, wordId: word.id, prompt: `Từ nào có nghĩa là "${word.vi}"?`, explanation: `${gloss(word)}.${ex}${wrongNote(d)}` }, word.word, d.map((w) => w.word), rng);
    }
    case "cloze": {
      const blank = makeCloze(word.word, word.example);
      if (!blank) return null;
      const d = pickDistractors(word, pool, 3, rng, (w) => w.word);
      return assemble({ id, kind, wordId: word.id, prompt: blank, explanation: `${gloss(word)}. Câu đầy đủ: ${word.example}${wrongNote(d)}` }, word.word, d.map((w) => w.word), rng);
    }
    case "listen": {
      if (opts.canSpeak === false) return null;
      const d = pickDistractors(word, pool, 3, rng, (w) => w.word);
      return assemble({ id, kind, wordId: word.id, prompt: "Nghe và chọn từ bạn vừa nghe", explanation: `${gloss(word)}.${ex}`, speak: word.word }, word.word, d.map((w) => w.word), rng);
    }
  }
}

/** Kiểu câu nào sinh được cho từ này (không cần rng). */
export function availableKinds(word: Word, opts: BuildOptions = {}): QuestionKind[] {
  const out: QuestionKind[] = ["meaning", "reverse"];
  if (makeCloze(word.word, word.example)) out.push("cloze");
  if (opts.canSpeak !== false) out.push("listen");
  if ((word.family ?? []).filter((f) => f.pos !== word.pos).length >= 2 && new RegExp(`\\b${escapeRe(word.word)}\\b`, "i").test(word.example)) out.push("family");
  if (word.syn?.length || word.ant?.length) out.push("synonym");
  if (word.coll?.some((c) => new RegExp(`\\b${escapeRe(word.word)}\\b`, "i").test(c))) out.push("collocation");
  return out;
}
