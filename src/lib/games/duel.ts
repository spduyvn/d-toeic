/**
 * Đấu với máy: 60 giây, ai nhiều điểm hơn thì thắng. Đối thủ là "máy" theo hạng, hoặc "bóng" chạy lại
 * ván tốt nhất của người chơi. Hàm thuần.
 */
export type DuelGame = "dung-sai" | "ghep-cap";
export type Versus = "may" | "bong";
export type DuelResult = "win" | "lose" | "draw";

export const DUEL_MS = 60_000;
/** Ít từ hơn mức này thì câu lặp lại quá nhiều. */
export const DUEL_MIN_WORDS = 8;
export const DUEL_WORDS = 40;
export const POINTS = { right: 10, bonus: 5, streak: 3, wrong: 15 } as const;

export const DUEL_TITLES: Record<DuelGame, string> = { "dung-sai": "Đường đua từ vựng", "ghep-cap": "Kéo co hội làng" };
export const isDuelGame = (s: string | null | undefined): s is DuelGame => !!s && Object.hasOwn(DUEL_TITLES, s);

export interface Tally {
  score: number;
  streak: number;
  right: number;
  wrong: number;
}
export const NO_TALLY: Tally = { score: 0, streak: 0, right: 0, wrong: 0 };

/** Đúng +10, từ câu đúng thứ ba liên tiếp thêm 5; sai −15 (đoán bừa thì lỗ), điểm không xuống dưới 0. `boost`: hệ số điểm khi đúng, khiên giữ điểm và chuỗi khi sai. */
export function tally(t: Tally, ok: boolean, boost: { mult: number; shield: boolean } = { mult: 1, shield: false }): Tally {
  if (!ok && boost.shield) return { ...t, wrong: t.wrong + 1 };
  if (!ok) return { ...t, score: Math.max(0, t.score - POINTS.wrong), streak: 0, wrong: t.wrong + 1 };
  const streak = t.streak + 1;
  return { ...t, score: t.score + Math.round((POINTS.right + (streak >= POINTS.streak ? POINTS.bonus : 0)) * boost.mult), streak, right: t.right + 1 };
}

/** Diễn biến một ván: điểm ngay sau mỗi câu trả lời. */
export interface Mark {
  t: number;
  score: number;
}
export function scoreAt(marks: readonly Mark[], t: number): number {
  let score = 0;
  for (const m of marks) {
    if (m.t > t) break;
    score = m.score;
  }
  return score;
}

/** `strength`: sức máy so với điểm trung bình của người chơi; `accuracy`: tỉ lệ máy trả lời đúng. */
export const RANKS = [
  { name: "Đồng", strength: 0.8, accuracy: 0.8 },
  { name: "Bạc", strength: 0.85, accuracy: 0.85 },
  { name: "Vàng", strength: 0.9, accuracy: 0.88 },
  { name: "Bạch kim", strength: 0.95, accuracy: 0.92 },
  { name: "Kim cương", strength: 1, accuracy: 0.95 },
] as const;
/** Thắng bao nhiêu trận thì lên hạng; thua liền bao nhiêu trận thì xuống hạng. */
export const STARS = 3;
export const LOSSES = 3;
const RECENT = 5;
/** Mức điểm giả định khi chưa đấu ván nào. */
const FIRST: Record<DuelGame, number> = { "dung-sai": 150, "ghep-cap": 100 };
const MIN_TARGET = 40;

export interface DuelState {
  rank: number;
  stars: number;
  /** Số trận thua liên tiếp. */
  losses: number;
  /** Điểm vài ván gần nhất của từng game, để chỉnh sức máy. */
  recent: Partial<Record<DuelGame, number[]>>;
  ghosts: Partial<Record<DuelGame, Mark[]>>;
}
export const NEW_DUEL: DuelState = { rank: 0, stars: 0, losses: 0, recent: {}, ghosts: {} };
export const ghostScore = (marks: readonly Mark[] | undefined) => marks?.at(-1)?.score ?? 0;

/** Điểm máy nhắm tới: trung bình các ván gần đây nhân sức của hạng, xê dịch 12% để không đoán trước được. */
export function targetFor(s: DuelState, game: DuelGame, rng: () => number): number {
  const runs = s.recent[game] ?? [];
  const avg = runs.length ? runs.reduce((a, b) => a + b, 0) / runs.length : FIRST[game];
  return Math.max(MIN_TARGET, avg * RANKS[s.rank].strength * (0.88 + 0.24 * rng()));
}

/** Dựng diễn biến ván của máy: trả lời đúng sai theo tỉ lệ cho tới khi đạt điểm nhắm, rồi rải đều trong 60 giây. */
export function makeRival(target: number, accuracy: number, rng: () => number): Mark[] {
  const scores: number[] = [];
  let t = NO_TALLY;
  while (t.score < target && scores.length < 200) {
    t = tally(t, rng() < accuracy);
    scores.push(t.score);
  }
  const step = DUEL_MS / (scores.length + 0.5);
  return scores.map((score, i) => ({ t: Math.round(step * (i + 1 + (rng() - 0.5) * 0.8)), score }));
}

export interface DuelOutcome {
  state: DuelState;
  /** Không có khi chạy ván đầu chưa có bóng. */
  result?: DuelResult;
  move: "up" | "down" | null;
  newGhost: boolean;
}

/** Kết thúc ván: cập nhật hạng (chỉ khi đấu máy), điểm gần đây và bóng. */
export function settleDuel(s: DuelState, o: { game: DuelGame; versus: Versus; marks: readonly Mark[]; rival: readonly Mark[] | null }): DuelOutcome {
  const mine = ghostScore(o.marks);
  const newGhost = mine > ghostScore(s.ghosts[o.game]);
  const next: DuelState = {
    ...s,
    // Bỏ ngang không trả lời câu nào thì không kéo điểm trung bình xuống
    recent: o.marks.length ? { ...s.recent, [o.game]: [...(s.recent[o.game] ?? []), mine].slice(-RECENT) } : s.recent,
    ghosts: newGhost ? { ...s.ghosts, [o.game]: [...o.marks] } : s.ghosts,
  };
  if (!o.rival) return { state: next, move: null, newGhost };
  const theirs = ghostScore(o.rival);
  const result: DuelResult = mine > theirs ? "win" : mine < theirs ? "lose" : "draw";
  if (o.versus === "bong" || result === "draw") return { state: next, result, move: null, newGhost };

  if (result === "win") {
    if (s.stars + 1 < STARS) return { state: { ...next, stars: s.stars + 1, losses: 0 }, result, move: null, newGhost };
    if (s.rank < RANKS.length - 1) return { state: { ...next, rank: s.rank + 1, stars: 0, losses: 0 }, result, move: "up", newGhost };
    return { state: { ...next, stars: STARS, losses: 0 }, result, move: null, newGhost };
  }
  if (s.losses + 1 < LOSSES) return { state: { ...next, losses: s.losses + 1 }, result, move: null, newGhost };
  if (s.rank > 0) return { state: { ...next, rank: s.rank - 1, stars: 0, losses: 0 }, result, move: "down", newGhost };
  return { state: { ...next, losses: 0 }, result, move: null, newGhost };
}
