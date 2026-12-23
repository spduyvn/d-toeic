/**
 * Bài xếp lớp thích ứng: 24 câu, xoay vòng bốn kỹ năng. Năng lực θ (thang 0,5-4,5 theo chặng) bắt đầu ở 2;
 * đúng thì tăng, sai thì giảm, bước nhỏ dần. Câu tiếp theo có mức gần θ nhất. Câu dễ hơn θ làm đúng chỉ được
 * nửa bước (và câu khó hơn θ làm sai chỉ mất nửa bước), để ngân hàng thiếu câu khó không làm lệch kết quả.
 */
import { shuffle } from "@/lib/random";
import { SKILLS, type Skill } from "@/lib/skills";
import { BANK, type BankItem } from "./bank";

export const PLACEMENT_LENGTH = 24;
export const THETA_START = 2;
const THETA_MIN = 0.5;
const THETA_MAX = 4.5;

export interface PlacementState {
  theta: number;
  asked: { id: string; skill: Skill; level: number; correct: boolean }[];
}

export const startPlacement = (): PlacementState => ({ theta: THETA_START, asked: [] });
export const placementDone = (s: PlacementState) => s.asked.length >= PLACEMENT_LENGTH;

export function stepSize(n: number): number {
  return n < 4 ? 0.6 : n < 12 ? 0.4 : 0.25;
}

/** Câu tiếp theo: kỹ năng theo vòng, mức gần θ nhất, chưa hỏi. */
export function nextItem(s: PlacementState, rng: () => number, bank: readonly BankItem[] = BANK): BankItem | null {
  if (placementDone(s)) return null;
  const skill = SKILLS[s.asked.length % SKILLS.length];
  const used = new Set(s.asked.map((a) => a.id));
  // Không hỏi hai câu của cùng một bài nghe/đọc.
  const usedGroups = new Set(s.asked.map((a) => a.id.split(":").slice(0, 2).join(":")));
  const pool = bank.filter((b) => b.skill === skill && !used.has(b.id) && !usedGroups.has(b.id.split(":").slice(0, 2).join(":")));
  if (!pool.length) return null;
  const target = Math.round(s.theta);
  return shuffle(pool, rng).sort((a, b) => Math.abs(a.level - target) - Math.abs(b.level - target))[0];
}

export function answer(s: PlacementState, item: BankItem, correct: boolean): PlacementState {
  const step = stepSize(s.asked.length);
  const easy = item.level < s.theta - 0.5;
  const hard = item.level > s.theta + 0.5;
  const delta = correct ? (easy ? step / 2 : step) : hard ? -step / 2 : -step;
  return {
    theta: Math.min(THETA_MAX, Math.max(THETA_MIN, s.theta + delta)),
    asked: [...s.asked, { id: item.id, skill: item.skill, level: item.level, correct }],
  };
}

/**
 * θ → điểm ước lượng. Người vững đến mức k (đúng mọi câu tới mức k, sai câu khó hơn) dừng ở θ trong khoảng
 * k + 0,25 đến k + 0,75, nên mốc sang chặng k + 1 (250, 400, 550 điểm) đặt ở θ = k + 0,2, ngoài khoảng dao động.
 */
export function thetaToScore(theta: number): number {
  const pts: [number, number][] = [
    [0.5, 50],
    [1.2, 250],
    [2.2, 400],
    [3.2, 550],
    [4.5, 680],
  ];
  for (let i = 1; i < pts.length; i += 1) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    if (theta <= x1) return Math.round((y0 + ((y1 - y0) * (theta - x0)) / (x1 - x0)) / 5) * 5;
  }
  return 680;
}

/** Điểm → chặng: dưới 250 là chặng 1, dưới 400 chặng 2, dưới 550 chặng 3, còn lại chặng 4. */
export function stageOfScore(score: number): number {
  return score < 250 ? 1 : score < 400 ? 2 : score < 550 ? 3 : 4;
}

export interface PlacementResult {
  theta: number;
  score: number;
  stage: number;
  bySkill: Record<Skill, { right: number; total: number }>;
}

export function placementResult(s: PlacementState): PlacementResult {
  const bySkill = Object.fromEntries(SKILLS.map((k) => [k, { right: 0, total: 0 }])) as PlacementResult["bySkill"];
  for (const a of s.asked) {
    bySkill[a.skill].total += 1;
    if (a.correct) bySkill[a.skill].right += 1;
  }
  const score = thetaToScore(s.theta);
  return { theta: s.theta, score, stage: stageOfScore(score), bySkill };
}
