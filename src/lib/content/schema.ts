import { ICON_NAMES } from "../icons";
import { z } from "zod";
import { SCENE_IDS } from "@/lib/listening/scenes";
import { VOICE_IDS } from "@/lib/listening/voices";

/** Chữ tiếng Việt hoặc tiếng Anh không rỗng, đã bỏ khoảng trắng thừa. */
export const Text = z
  .string()
  .min(1)
  .refine((s) => s === s.trim() && !/\s{2,}/.test(s), "có khoảng trắng thừa");

export const Id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "mã chỉ gồm a-z, 0-9 và dấu gạch ngang");

export const StageSchema = z.object({
  id: Id,
  order: z.number().int().min(1),
  name: Text,
  scoreFrom: z.number().int().min(0).max(990),
  scoreTo: z.number().int().min(0).max(990),
  summary: Text,
  goals: z.object({ vocab: Text, grammar: Text, listening: Text, reading: Text }),
});
export type Stage = z.infer<typeof StageSchema>;

export const StagesSchema = z.array(StageSchema).min(1);

// ===== Từ vựng =====

export const POS = ["n", "v", "adj", "adv", "prep", "conj", "pron", "phr"] as const;

export const FamilyFormSchema = z.object({ form: Text, pos: z.enum(POS) });

export const WordSchema = z.object({
  /** Mã ổn định = slug(word); tiến độ người học lưu theo mã này, không được đổi. */
  id: Id,
  word: Text,
  pos: z.enum(POS),
  /** IPA giọng Mỹ, dạng /.../ */
  ipa: Text,
  /** Nghĩa tiếng Việt, ngắn gọn, không trùng nghĩa với từ khác. */
  vi: Text,
  topic: Id,
  /** Chặng 1-4 (0-250, 250-400, 400-550, 550-650+). */
  stage: z.number().int().min(1).max(4),
  /** Tần suất trong đề TOEIC, ước lượng: 3 rất hay gặp, 2 thường gặp, 1 ít gặp. */
  freq: z.number().int().min(1).max(3),
  example: Text,
  example2: Text.optional(),
  family: z.array(FamilyFormSchema).optional(),
  syn: z.array(Text).optional(),
  ant: z.array(Text).optional(),
  coll: z.array(Text).optional(),
  /** Mẹo nhớ (tùy chọn). */
  mnemonic: Text.optional(),
  /** Cảnh báo từ dễ nhầm, đồng âm hoặc nhiều nghĩa. */
  confusable: Text.optional(),
});
export type Word = z.infer<typeof WordSchema>;
export type Pos = (typeof POS)[number];

export const TopicSchema = z.object({ id: Id, name: Text, en: Text });
export const GroupSchema = z.object({ id: Id, name: Text, icon: z.enum(ICON_NAMES), blurb: Text, topics: z.array(TopicSchema).min(1) });
export type Topic = z.infer<typeof TopicSchema>;
export type Group = z.infer<typeof GroupSchema>;
export const GroupsSchema = z.array(GroupSchema).min(1);
export const WordsSchema = z.array(WordSchema);

// ===== Từ điển nhỏ =====

/** content/dictionary.json: từ ngoài kho, và từ trong kho cần thêm nghĩa thường gặp. Bỏ `ipa` khi kho đã có. */
export const DictionaryFileSchema = z.object({
  entries: z.record(z.string(), z.object({ pos: z.enum([...POS, "x"]), ipa: z.string().regex(/^\/.+\/$/).optional(), vi: Text })),
  /** Dạng bất quy tắc → dạng gốc. */
  forms: z.record(z.string(), z.string()),
  /** Tên riêng viết thường. */
  names: z.array(z.string().regex(/^[a-zà-ÿ-]+$/)),
});
export type DictionaryFile = z.infer<typeof DictionaryFileSchema>;

/** content/translations/<bộ>.json: câu tiếng Anh → bản dịch. */
export const TranslationsSchema = z.record(z.string(), z.string());

// ===== Ngữ pháp và Part 5/6 =====

/** Câu trắc nghiệm một chỗ trống: câu có đúng một "_____", bốn phương án, chỉ số đáp án, lời giải tiếng Việt. */
export const ChoiceSchema = z.object({
  q: Text,
  options: z.array(Text).length(4),
  answer: z.number().int().min(0).max(3),
  why: Text,
});

export const ExerciseSchema = ChoiceSchema.extend({ id: Id });
export type Exercise = z.infer<typeof ExerciseSchema>;

export const GrammarTopicSchema = z.object({
  /** Mã ổn định; tiến độ và nhãn câu Part 5/6 trỏ tới mã này, không được đổi. */
  id: Id,
  order: z.number().int().min(1),
  stage: z.number().int().min(1).max(4),
  title: Text,
  /** Một câu tóm tắt: chủ điểm này giúp làm loại câu nào. */
  summary: Text,
  /** Giải thích ngắn, mỗi phần tử một đoạn. Cho phép **in đậm**. */
  explain: z.array(Text).min(1),
  /** Bảng công thức: dạng, cách dùng, ví dụ. */
  patterns: z.array(z.object({ form: Text, use: Text, example: Text })).min(1),
  examples: z.array(z.object({ en: Text, vi: Text })).min(2),
  /** Lỗi hay gặp trong TOEIC: câu sai, câu đúng, vì sao. */
  mistakes: z.array(z.object({ wrong: Text, right: Text, why: Text })).min(2),
  /** Mẹo nhận dạng câu hỏi Part 5/6. */
  tips: z.array(Text).min(1),
  exercises: z.array(ExerciseSchema).min(8).max(15),
});
export type GrammarTopic = z.infer<typeof GrammarTopicSchema>;

/** Câu Part 5. `topics` rỗng nghĩa là câu chọn từ theo nghĩa (từ vựng). */
export const Part5Schema = ChoiceSchema.extend({ id: Id, group: Id, topics: z.array(Id) });
export type Part5Item = z.infer<typeof Part5Schema>;
export const Part5ListSchema = z.array(Part5Schema);

export const BlankSchema = z.object({
  options: z.array(Text).length(4),
  answer: z.number().int().min(0).max(3),
  why: Text,
  topics: z.array(Id),
});
export type Blank = z.infer<typeof BlankSchema>;

/** Đoạn Part 6: chỗ trống đánh dấu [1], [2]... theo thứ tự của `blanks`. */
export const Part6Schema = z.object({
  id: Id,
  group: Id,
  /** Loại văn bản: Email, Thông báo... */
  kind: Text,
  /** Tên tiếng Việt của đoạn. */
  title: Text,
  text: z.string().min(1),
  blanks: z.array(BlankSchema).min(1).max(4),
});
export type Part6Item = z.infer<typeof Part6Schema>;
export const Part6ListSchema = z.array(Part6Schema);

// ===== Nghe Part 1-4 =====

/** Câu nói thành tiếng: chữ thường in, có dấu câu cuối. Mỗi câu nói là một tệp âm thanh. */
const Spoken = Text.refine((s) => /[.?!]$/.test(s), "câu nói phải kết thúc bằng dấu . ? hoặc !");
const VoiceRef = z.enum(VOICE_IDS);
const Stage = z.number().int().min(1).max(4);

/** Part 1: một ảnh, bốn câu mô tả đọc lên; `answer` là câu mô tả đúng. */
export const Part1Schema = z.object({
  id: Id,
  scene: z.enum(SCENE_IDS),
  stage: Stage,
  voice: VoiceRef,
  /** nguoi: hành động của người; vat: đồ vật, khung cảnh. */
  skill: z.enum(["nguoi", "vat"]),
  statements: z.array(Spoken).length(4),
  answer: z.number().int().min(0).max(3),
  why: Text,
});
export type Part1Item = z.infer<typeof Part1Schema>;

export const PART2_SKILLS = ["who", "what", "which", "when", "where", "why", "how", "yesno", "choice", "suggestion", "request", "statement"] as const;

/** Part 2: một câu hỏi hoặc câu nói, ba lời đáp (giọng khác). */
export const Part2Schema = z.object({
  id: Id,
  stage: Stage,
  skill: z.enum(PART2_SKILLS),
  voiceQ: VoiceRef,
  voiceA: VoiceRef,
  question: Spoken,
  responses: z.array(Spoken).length(3),
  answer: z.number().int().min(0).max(2),
  why: Text,
});
export type Part2Item = z.infer<typeof Part2Schema>;

export const TALK_SKILLS = ["chu-de", "chi-tiet", "suy-luan", "tiep-theo"] as const;

/** Câu hỏi Part 3/4: in sẵn bằng tiếng Anh như đề thật, lời giải tiếng Việt. */
export const TalkQuestionSchema = z.object({
  q: Text.refine((s) => s.endsWith("?"), "câu hỏi phải kết thúc bằng dấu ?"),
  options: z.array(Text).length(4),
  answer: z.number().int().min(0).max(3),
  why: Text,
  skill: z.enum(TALK_SKILLS),
});
export type TalkQuestion = z.infer<typeof TalkQuestionSchema>;

/** Part 3: hội thoại; mỗi lượt nói của một người, người nói phải có trong `speakers`. */
export const Part3Schema = z.object({
  id: Id,
  stage: Stage,
  title: Text,
  speakers: z.record(Text, VoiceRef),
  turns: z.array(z.object({ speaker: Text, text: Spoken })).min(3),
  questions: z.array(TalkQuestionSchema).length(3),
});
export type Part3Item = z.infer<typeof Part3Schema>;

/** Part 4: bài nói một người, chia đoạn. */
export const Part4Schema = z.object({
  id: Id,
  stage: Stage,
  title: Text,
  voice: VoiceRef,
  paragraphs: z.array(Spoken).min(1),
  questions: z.array(TalkQuestionSchema).length(3),
});
export type Part4Item = z.infer<typeof Part4Schema>;

export const Part1ListSchema = z.array(Part1Schema).min(1);
export const Part2ListSchema = z.array(Part2Schema).min(1);
export const Part3ListSchema = z.array(Part3Schema).min(1);
export const Part4ListSchema = z.array(Part4Schema).min(1);

/** public/audio/index.json do tools/audio/render.mjs ghi: mã tệp → số byte. */
export const AudioIndexSchema = z.object({
  engine: Text,
  files: z.record(z.string().regex(/^[0-9a-z]+$/), z.number().int().positive()),
});
export type AudioIndex = z.infer<typeof AudioIndexSchema>;

// ===== Đọc Part 7 =====

export const P7_FORMATS = ["don", "chuoi", "kep", "ba"] as const;
export const P7_SKILLS = ["chu-de", "chi-tiet", "suy-luan", "khong-dung", "tu-dong-nghia", "chen-cau", "lien-ket", "y-dinh", "tiep-theo"] as const;

/** Câu hỏi Part 7. `ordered`: giữ nguyên thứ tự phương án (câu chèn câu [1]-[4]). */
export const ReadingQuestionSchema = z.object({
  q: Text,
  options: z.array(Text).length(4),
  answer: z.number().int().min(0).max(3),
  why: Text,
  skill: z.enum(P7_SKILLS),
  ordered: z.boolean().optional(),
});
export type ReadingQuestion = z.infer<typeof ReadingQuestionSchema>;

/** Bộ Part 7: đơn (1 bài), chuỗi tin nhắn (1 bài), ghép đôi (2 bài), ghép ba (3 bài). */
export const Part7Schema = z.object({
  id: Id,
  group: Id,
  stage: Stage,
  format: z.enum(P7_FORMATS),
  title: Text,
  passages: z.array(z.object({ kind: Text, text: z.string().min(1) })).min(1).max(3),
  questions: z.array(ReadingQuestionSchema).min(2).max(5),
});
export type Part7Item = z.infer<typeof Part7Schema>;
export const Part7ListSchema = z.array(Part7Schema).min(1);

// ===== Phát âm =====

export const PairWordSchema = z.object({ word: Text, ipa: z.string().regex(/^\/.+\/$/), vi: Text });
export const PairGroupSchema = z.object({ id: Id, contrast: Text, tip: Text, pairs: z.array(z.tuple([PairWordSchema, PairWordSchema])).min(1) });
export type PairWord = z.infer<typeof PairWordSchema>;
export type PairGroup = z.infer<typeof PairGroupSchema>;
export const PairGroupsSchema = z.array(PairGroupSchema).min(1);
