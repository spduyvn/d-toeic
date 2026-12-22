import { z } from "zod";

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
export const GroupSchema = z.object({ id: Id, name: Text, icon: z.string().min(1), blurb: Text, topics: z.array(TopicSchema).min(1) });
export type Topic = z.infer<typeof TopicSchema>;
export type Group = z.infer<typeof GroupSchema>;
export const GroupsSchema = z.array(GroupSchema).min(1);
export const WordsSchema = z.array(WordSchema);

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
