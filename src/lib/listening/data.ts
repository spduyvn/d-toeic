/** Nội dung nghe đóng gói cùng bản build (content/listening) và cách chia thành câu có âm thanh. */
import part1Json from "@content/listening/part1.json";
import part2Json from "@content/listening/part2.json";
import part3Json from "@content/listening/part3.json";
import part4Json from "@content/listening/part4.json";
import type { Part1Item, Part2Item, Part3Item, Part4Item, TalkQuestion } from "@/lib/content/schema";
import { pairClips } from "@/lib/pronunciation/pairs";
import { clip, splitSentences, type Clip } from "./clip";

// Dữ liệu đã được validate-content kiểm tra trong CI, nên ở đây chỉ ép kiểu.
export const PART1 = part1Json as unknown as Part1Item[];
export const PART2 = part2Json as unknown as Part2Item[];
export const PART3 = part3Json as unknown as Part3Item[];
export const PART4 = part4Json as unknown as Part4Item[];

export type ListeningPart = 1 | 2 | 3 | 4;
export { LISTENING_SOURCES, type ListeningSource } from "./sources";

/** Một lượt nói (Part 3) hoặc một đoạn (Part 4), đã chia câu. */
export interface Turn {
  speaker?: string;
  clips: Clip[];
}

/** Bài nghe Part 3/4 chuẩn hóa về một dạng chung cho trình phát và trình chạy bài. */
export interface Talk {
  id: string;
  part: 3 | 4;
  stage: number;
  title: string;
  turns: Turn[];
  questions: TalkQuestion[];
}

export const part1Clips = (p: Part1Item): Clip[] => p.statements.map((s) => clip(p.voice, s));
export const part2Clips = (p: Part2Item): { question: Clip; responses: Clip[] } => ({
  question: clip(p.voiceQ, p.question),
  responses: p.responses.map((r) => clip(p.voiceA, r)),
});

export function talkOf(p: Part3Item | Part4Item): Talk {
  if ("turns" in p) {
    return {
      id: p.id,
      part: 3,
      stage: p.stage,
      title: p.title,
      questions: p.questions,
      turns: p.turns.map((t) => ({ speaker: t.speaker, clips: splitSentences(t.text).map((s) => clip(p.speakers[t.speaker], s)) })),
    };
  }
  return {
    id: p.id,
    part: 4,
    stage: p.stage,
    title: p.title,
    questions: p.questions,
    turns: p.paragraphs.map((text) => ({ clips: splitSentences(text).map((s) => clip(p.voice, s)) })),
  };
}

export const TALKS: Talk[] = [...PART3.map(talkOf), ...PART4.map(talkOf)];

/** Mã câu hỏi thứ n (tính từ 1) của bài Part 3/4. */
export const talkQuestionId = (talkId: string, n: number) => `${talkId}-${n}`;

/** Mọi câu có âm thanh, không trùng mã: danh sách để dựng âm thanh và kiểm tra gói. */
export function allClips(): Clip[] {
  const map = new Map<string, Clip>();
  const add = (c: Clip) => map.set(c.key, c);
  for (const p of PART1) part1Clips(p).forEach(add);
  for (const p of PART2) {
    const c = part2Clips(p);
    add(c.question);
    c.responses.forEach(add);
  }
  for (const t of TALKS) t.turns.forEach((turn) => turn.clips.forEach(add));
  // Từ đọc riêng của bài luyện cặp âm (trang Phát âm) dùng chung gói âm thanh
  pairClips().forEach(add);
  return [...map.values()];
}

/** Mọi câu tiếng Anh của phần Nghe hiện cho người học (lời nói, câu hỏi, phương án): bản dịch phải phủ hết. */
export function listeningTexts(): string[] {
  return [
    ...PART1.flatMap((p) => p.statements),
    ...PART2.flatMap((p) => [p.question, ...p.responses]),
    ...TALKS.flatMap((t) => [...t.turns.flatMap((x) => x.clips.map((c) => c.text)), ...t.questions.flatMap((q) => [q.q, ...q.options])]),
  ];
}

/** Câu chép chính tả: lấy câu đúng của Part 1/2 và từng câu Part 3/4. */
export interface DictationItem {
  id: string;
  stage: number;
  /** Nguồn để mở lại bài gốc. */
  from: string;
  clip: Clip;
  words: number;
}

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

function buildDictation(): DictationItem[] {
  const out: DictationItem[] = [];
  const seen = new Set<string>();
  const push = (id: string, stage: number, from: string, c: Clip) => {
    const words = wordCount(c.text);
    // Câu quá ngắn thì dễ, quá dài thì nản; câu có chữ số thì khó so (50 hay fifty).
    if (words < 4 || words > 16 || /\d/.test(c.text) || seen.has(c.text)) return;
    seen.add(c.text);
    out.push({ id, stage, from, clip: c, words });
  };
  for (const p of PART1) push(`${p.id}:0`, p.stage, p.id, part1Clips(p)[p.answer]);
  for (const p of PART2) {
    const c = part2Clips(p);
    push(`${p.id}:q`, p.stage, p.id, c.question);
    push(`${p.id}:a`, p.stage, p.id, c.responses[p.answer]);
  }
  for (const t of TALKS) {
    let n = 0;
    for (const turn of t.turns) for (const c of turn.clips) push(`${t.id}:${n++}`, t.stage, t.id, c);
  }
  return out;
}

export const DICTATION: DictationItem[] = buildDictation();

/** Mã câu trả lời → kỹ năng (loại câu hỏi), để thống kê điểm yếu theo dạng. */
export const SKILL_OF = new Map<string, string>();
for (const p of PART1) SKILL_OF.set(p.id, p.skill);
for (const p of PART2) SKILL_OF.set(p.id, p.skill);
for (const t of TALKS) t.questions.forEach((q, i) => SKILL_OF.set(talkQuestionId(t.id, i + 1), q.skill));

export const SKILL_LABELS: Record<string, string> = {
  nguoi: "Ảnh có người",
  vat: "Ảnh đồ vật, cảnh",
  who: "Who",
  what: "What",
  which: "Which",
  when: "When",
  where: "Where",
  why: "Why",
  how: "How",
  yesno: "Yes/No, câu hỏi đuôi",
  choice: "Câu hỏi lựa chọn",
  suggestion: "Lời rủ, gợi ý",
  request: "Lời nhờ, đề nghị",
  statement: "Câu trần thuật",
  "chu-de": "Chủ đề, mục đích",
  "chi-tiet": "Chi tiết",
  "suy-luan": "Suy luận",
  "tiep-theo": "Việc tiếp theo, đề xuất",
};
