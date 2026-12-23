/** Bài kiểm tra cuối chặng: 30 câu cố định theo chặng, đạt từ 70% thì lên chặng sau. */
import { seeded, shuffle } from "@/lib/random";
import type { Skill } from "@/lib/skills";
import { BANK, type BankItem } from "./bank";

export const STAGE_TEST_MIX: Record<Skill, number> = { vocab: 10, grammar: 8, listening: 6, reading: 6 };
export const STAGE_TEST_LENGTH = Object.values(STAGE_TEST_MIX).reduce((a, b) => a + b, 0);
export const PASS_RATE = 0.7;

/**
 * Chọn câu cho bài kiểm tra chặng `stage`: ưu tiên câu đúng mức của chặng, thiếu thì lấy chặng thấp hơn gần nhất
 * (ngân hàng chặng 4 còn ít, sẽ bổ sung ở mốc 7). Mỗi bài nghe/đọc chỉ lấy một câu.
 */
export function buildStageTest(stage: number, seed: number, bank: readonly BankItem[] = BANK): BankItem[] {
  const rng = seeded(seed);
  const out: BankItem[] = [];
  for (const [skill, count] of Object.entries(STAGE_TEST_MIX) as [Skill, number][]) {
    const groups = new Set<string>();
    const pool = shuffle(
      bank.filter((b) => b.skill === skill && b.level <= stage),
      rng,
    ).sort((a, b) => b.level - a.level);
    for (const b of pool) {
      const g = b.id.split(":").slice(0, 2).join(":");
      if (groups.has(g)) continue;
      groups.add(g);
      out.push(b);
      if (out.filter((x) => x.skill === skill).length >= count) break;
    }
  }
  return out;
}

export interface StageTestResult {
  stage: number;
  right: number;
  total: number;
  passed: boolean;
  bySkill: Record<Skill, { right: number; total: number }>;
}

export function gradeStageTest(stage: number, items: readonly BankItem[], correct: readonly boolean[]): StageTestResult {
  const bySkill = { vocab: { right: 0, total: 0 }, grammar: { right: 0, total: 0 }, listening: { right: 0, total: 0 }, reading: { right: 0, total: 0 } };
  items.forEach((it, i) => {
    bySkill[it.skill].total += 1;
    if (correct[i]) bySkill[it.skill].right += 1;
  });
  const right = correct.filter(Boolean).length;
  return { stage, right, total: items.length, passed: right >= Math.ceil(items.length * PASS_RATE), bySkill };
}
