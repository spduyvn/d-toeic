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
