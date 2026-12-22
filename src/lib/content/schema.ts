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
