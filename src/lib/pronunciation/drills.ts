/**
 * Luyện phát âm: nghe phân biệt cặp âm dễ nhầm, đoán trọng âm của từ trong kho và đọc to câu ví dụ
 * có chấm từng từ (nhận dạng giọng nói của trình duyệt). Hàm thuần; phần nghe/nói ở components/pronunciation.
 */
import type { PairWord, Word } from "@/lib/content/schema";
import { shuffle } from "@/lib/random";
import { countSyllables, levenshtein, normalizeSpeech, scoreSpeech, stressedSyllable, type SpeechGrade } from "./ipa";
import { PAIR_GROUPS, PAIR_VOICES } from "./pairs";
import type { VoiceId } from "@/lib/listening/voices";

export const allPairs = (groupId = "all") =>
  PAIR_GROUPS.filter((g) => groupId === "all" || g.id === groupId).flatMap((g) => g.pairs.map((pair, i) => ({ group: g, pair, index: i })));

/** Mã câu cặp âm: khóa câu trả lời đã lưu (nguồn "pronunciation"), không đổi khi sửa nội dung khác. */
export const pairItemId = (groupId: string, index: number) => `pair:${groupId}:${index}`;

export interface PairQuestion {
  id: string;
  groupId: string;
  /** Từ sẽ được đọc to */
  heard: PairWord;
  voice: VoiceId;
  /** Hai phương án theo thứ tự đã xáo */
  options: [PairWord, PairWord];
  correctIndex: 0 | 1;
}

/** Câu "nghe và chọn từ vừa nghe" cho các cặp âm của một nhóm (hoặc tất cả). */
export function buildPairQuiz(groupId: string, count: number, rng: () => number = Math.random): PairQuestion[] {
  const picked = shuffle(allPairs(groupId), rng).slice(0, count);
  return picked.map(({ group, pair, index }) => {
    const options = shuffle(pair, rng) as [PairWord, PairWord];
    const heard = pair[rng() < 0.5 ? 0 : 1];
    const voice = PAIR_VOICES[Math.floor(rng() * PAIR_VOICES.length)];
    return { id: pairItemId(group.id, index), groupId: group.id, heard, voice, options, correctIndex: options.indexOf(heard) as 0 | 1 };
  });
}

export type PairJudgement = SpeechGrade | "confused";

/** Chấm bản đọc một từ trong cặp: "confused" nghĩa là máy nghe ra từ còn lại của cặp. */
export function judgePair(target: string, other: string, heard: string[]): { verdict: PairJudgement; heard: string } {
  const mine = scoreSpeech(target, heard);
  const theirs = scoreSpeech(other, heard);
  if (theirs.grade === "good" && theirs.similarity > mine.similarity) return { verdict: "confused", heard: theirs.heard };
  return { verdict: mine.grade, heard: mine.heard };
}

// ===== Trọng âm =====

export interface StressQuestion {
  id: string;
  wordId: string;
  word: string;
  ipa: string;
  /** IPA đã bỏ dấu trọng âm để không lộ đáp án */
  plainIpa: string;
  syllables: number;
  /** Âm tiết mang trọng âm chính, đếm từ 1 */
  answer: number;
  vi: string;
}

export const stripStress = (ipa: string) => ipa.replace(/[ˈˌ]/g, "");

/** Từ đơn có 2-5 âm tiết và có dấu trọng âm trong IPA. */
export function stressWords(words: Word[]): Word[] {
  return words.filter((x) => {
    const n = countSyllables(x.ipa);
    return n >= 2 && n <= 5 && stressedSyllable(x.ipa) !== null && !/\s/.test(x.word);
  });
}

export const stressItemId = (wordId: string) => `stress:${wordId}`;

/** Câu đoán trọng âm, ưu tiên từ của các chặng đã học (≤ stage). */
export function buildStressQuiz(words: Word[], count: number, opts: { stage?: number; rng?: () => number } = {}): StressQuestion[] {
  const rng = opts.rng ?? Math.random;
  const pool = stressWords(words);
  const near = opts.stage ? pool.filter((w) => w.stage <= opts.stage!) : pool;
  return shuffle(near.length >= count ? near : pool, rng)
    .slice(0, count)
    .map((x) => ({ id: stressItemId(x.id), wordId: x.id, word: x.word, ipa: x.ipa, plainIpa: stripStress(x.ipa), syllables: countSyllables(x.ipa), answer: stressedSyllable(x.ipa)!, vi: x.vi }));
}

// ===== Đọc cả câu =====

export interface TokenScore {
  word: string;
  grade: SpeechGrade;
  /** Từ nghe được ứng với từ này (nếu có) */
  heard?: string;
}

export interface SentenceScore {
  grade: SpeechGrade;
  /** 0..1: good = 1, close = 0,5, retry = 0, trung bình theo từ */
  score: number;
  tokens: TokenScore[];
  heard: string;
}

const similarity = (a: string, b: string) => (a === b ? 1 : 1 - levenshtein(a, b) / Math.max(a.length, b.length));
const gradeOf = (sim: number): SpeechGrade => (sim >= 0.9 ? "good" : sim >= 0.6 ? "close" : "retry");
const pairCost = (sim: number) => (sim >= 0.6 ? 1 - sim : 2);

/** Xếp thẳng hàng từ cần đọc với từ nghe được (quy hoạch động) rồi chấm từng từ. */
export function alignTokens(target: string[], heard: string[]): TokenScore[] {
  const n = target.length;
  const m = heard.length;
  const cost = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0));
  for (let i = 1; i <= n; i += 1) cost[i][0] = i;
  for (let j = 1; j <= m; j += 1) cost[0][j] = j;
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      // Ghép hai từ giống nhau rẻ, ghép hai từ khác nhau đắt hơn bỏ qua cả hai
      cost[i][j] = Math.min(cost[i - 1][j] + 1, cost[i][j - 1] + 1, cost[i - 1][j - 1] + pairCost(similarity(target[i - 1], heard[j - 1])));
    }
  }
  const out: TokenScore[] = [];
  let i = n;
  let j = m;
  while (i > 0) {
    if (j > 0) {
      const sim = similarity(target[i - 1], heard[j - 1]);
      if (cost[i][j] === cost[i - 1][j - 1] + pairCost(sim)) {
        out.unshift(sim >= 0.6 ? { word: target[i - 1], grade: gradeOf(sim), heard: heard[j - 1] } : { word: target[i - 1], grade: "retry" });
        i -= 1;
        j -= 1;
        continue;
      }
      if (cost[i][j] === cost[i][j - 1] + 1) {
        j -= 1;
        continue;
      }
    }
    out.unshift({ word: target[i - 1], grade: "retry" });
    i -= 1;
  }
  return out;
}

const POINTS: Record<SpeechGrade, number> = { good: 1, close: 0.5, retry: 0 };

/** Chấm bản đọc cả câu; lấy phương án nhận dạng có điểm cao nhất. */
export function scoreSentence(target: string, heard: string | string[]): SentenceScore {
  const goal = normalizeSpeech(target).split(" ").filter(Boolean);
  const options = (Array.isArray(heard) ? heard : [heard]).map(normalizeSpeech).filter(Boolean);
  if (!goal.length || !options.length) return { grade: "retry", score: 0, tokens: goal.map((word) => ({ word, grade: "retry" as const })), heard: options[0] ?? "" };
  let best: SentenceScore | null = null;
  for (const option of options) {
    const tokens = alignTokens(goal, option.split(" "));
    const score = tokens.reduce((s, t) => s + POINTS[t.grade], 0) / tokens.length;
    if (!best || score > best.score) best = { grade: score >= 0.85 ? "good" : score >= 0.55 ? "close" : "retry", score: Math.round(score * 100) / 100, tokens, heard: option };
  }
  return best!;
}

export interface PracticeSentence {
  id: string;
  wordId: string;
  text: string;
}

/** Câu ví dụ để luyện đọc to: 5-12 từ, của các chặng đã học. */
export function practiceSentences(words: Word[], stage = 4): PracticeSentence[] {
  return words
    .filter((w) => w.stage <= stage)
    .flatMap((w) => [w.example, w.example2].flatMap((text, i) => (text ? [{ id: `read:${w.id}:${i + 1}`, wordId: w.id, text }] : [])))
    .filter(({ text }) => {
      const n = text.split(/\s+/).length;
      return n >= 5 && n <= 12;
    });
}
