/**
 * Luật game Chữ rơi: nghĩa rơi xuống, gõ đúng từ trước khi chạm đáy. Gõ sai một chữ thì từ tụt xuống một nấc,
 * nên thử bừa từng chữ cái không có lợi. Hàm thuần; màn hình gọi `stepFall` theo từng khung hình.
 */
import type { Word } from "@/lib/content/schema";
import { shuffle } from "@/lib/random";
import { FALL_BOOSTS, FALL_MS, fallSpeed, FIRST_SURPRISE_MS, surpriseMs, type FallBoost } from "./boosts";
import { conflicts } from "./match";
import { FULL_LIFE, hit, type Life } from "./survival";

export const LANES = 2;
export const MAX_DROPS = 4;
/** Gõ sai thì tụt bấy nhiêu phần chiều cao. */
export const SLIP = 0.08;

export interface Drop {
  key: number;
  word: Word;
  letters: string;
  /** Các chữ cái xáo trộn, cho người chơi bằng cách bấm. */
  tiles: string[];
  /** Chỉ số trong `tiles` đã dùng, theo thứ tự gõ. */
  used: number[];
  lane: number;
  /** 0 ở trên cùng, 1 là chạm đáy. */
  y: number;
  fallMs: number;
}
export interface FallState extends Life {
  drops: Drop[];
  queue: Word[];
  /** Bao lâu nữa có từ mới. */
  wait: number;
  active: number | null;
  seq: number;
  cleared: number;
  /** Số lần để từ chạm đáy. */
  lost: number;
  missed: Word[];
  /** Từ vừa xong hoặc vừa lỡ, và chỗ nó dừng (để vẽ hiệu ứng). */
  last: { word: Word; ok: boolean; lane: number; y: number } | null;
  /** Số lần gõ sai chữ. */
  slips: number;
  /** Buff hoặc debuff vừa ra; `left` là thời gian còn tác dụng, `n` tăng mỗi lần. */
  boost: { kind: FallBoost; left: number; n: number } | null;
  /** Bao lâu nữa có bất ngờ mới. */
  surprise: number;
}

export const startFall = (words: readonly Word[]): FallState => ({ ...FULL_LIFE, drops: [], queue: [...words], wait: 0, active: null, seq: 0, cleared: 0, lost: 0, missed: [], last: null, slips: 0, boost: null, surprise: FIRST_SURPRISE_MS });

export const level = (cleared: number) => Math.floor(cleared / 5);
/** Rơi nhanh dần theo số từ đã gõ được; từ dài được thêm thời gian. */
export const fallMs = (cleared: number, length: number) => Math.max(7000, 14_000 - 700 * level(cleared)) + 500 * Math.max(0, length - 4);
export const spawnMs = (cleared: number) => Math.max(2800, 6000 - 400 * level(cleared));

const lowest = (drops: readonly Drop[]) => drops.reduce<Drop | undefined>((a, b) => (!a || b.y > a.y ? b : a), undefined);
/** Từ đang gõ: từ đã chọn, không thì từ thấp nhất. */
export const targetOf = (s: FallState) => s.drops.find((d) => d.key === s.active) ?? lowest(s.drops);
export const typedText = (d: Drop) => d.used.map((i) => d.tiles[i]).join("");

function spawn(s: FallState, words: readonly Word[], rng: () => number): FallState {
  const busy = (w: Word) => s.drops.some((d) => d.word.id === w.id || conflicts(d.word, w));
  let queue = s.queue;
  if (!queue.some((w) => !busy(w))) queue = [...queue, ...shuffle(words, rng)];
  const at = queue.findIndex((w) => !busy(w));
  if (at < 0) return { ...s, wait: spawnMs(s.cleared) };
  const word = queue[at];
  const letters = word.word.toLowerCase();
  const drop: Drop = { key: s.seq, word, letters, tiles: shuffle([...letters], rng), used: [], lane: s.seq % LANES, y: 0, fallMs: fallMs(s.cleared, letters.length) };
  return { ...s, drops: [...s.drops, drop], queue: queue.filter((_, i) => i !== at), seq: s.seq + 1, wait: spawnMs(s.cleared) };
}

const LIFT = 0.3;
/** Kéo các thùng trong một làn lên cùng một đoạn, để không thùng nào chồng lên thùng khác. */
const lift = (drops: readonly Drop[]) =>
  drops.map((d) => ({ ...d, y: d.y - Math.min(LIFT, ...drops.filter((x) => x.lane === d.lane).map((x) => x.y)) }));

/** Tung một buff hoặc debuff dùng được lúc này, không lặp loại vừa ra. */
export function surprise(s: FallState, words: readonly Word[], rng: () => number): FallState {
  const target = targetOf(s);
  if (!target) return s;
  const usable: Record<FallBoost, boolean> = {
    slow: true,
    gust: true,
    lift: s.drops.some((d) => d.y > LIFT),
    gift: target.letters.length - target.used.length > 2,
    extra: s.drops.length < MAX_DROPS && !s.drops.some((d) => d.lane === s.seq % LANES && d.y < 0.35),
  };
  const kinds = (Object.keys(FALL_BOOSTS) as FallBoost[]).filter((k) => usable[k] && k !== s.boost?.kind);
  const kind = kinds[Math.min(kinds.length - 1, Math.floor(rng() * kinds.length))];
  const next: FallState = { ...s, boost: { kind, left: FALL_MS[kind] ?? 0, n: (s.boost?.n ?? 0) + 1 }, surprise: surpriseMs(rng) };
  if (kind === "extra") return spawn(next, words, rng);
  // Vừa kéo lên thì hoãn thùng mới để không rơi chồng
  if (kind === "lift") return { ...next, drops: lift(next.drops), wait: Math.max(next.wait, spawnMs(next.cleared)) };
  if (kind === "gift") {
    let d = target;
    for (let i = 0; i < 2; i += 1) d = { ...d, used: [...d.used, freeTile(d, d.letters[d.used.length])] };
    return { ...patch(next, d), active: d.key };
  }
  return next;
}

/** Trôi thêm `dt` ms: từ rơi xuống, từ chạm đáy mất một mạng, đến lượt thì thả từ mới. */
export function stepFall(s: FallState, dt: number, words: readonly Word[], rng: () => number): FallState {
  if (s.lives <= 0) return s;
  const speed = fallSpeed(s.boost && s.boost.left > 0 ? s.boost.kind : null);
  const moved = s.drops.map((d) => ({ ...d, y: d.y + (dt * speed) / d.fallMs }));
  let next: FallState = { ...s, boost: s.boost && { ...s.boost, left: Math.max(0, s.boost.left - dt) }, surprise: s.surprise - dt, wait: s.wait - dt, drops: moved.filter((d) => d.y < 1) };
  for (const d of moved) {
    if (d.y < 1) continue;
    next = { ...next, ...hit(next, false), lost: next.lost + 1, last: { word: d.word, ok: false, lane: d.lane, y: 1 }, missed: next.missed.some((w) => w.id === d.word.id) ? next.missed : [...next.missed, d.word], active: next.active === d.key ? null : next.active };
  }
  if (next.lives > 0 && (next.drops.length === 0 || (next.wait <= 0 && next.drops.length < MAX_DROPS))) next = spawn(next, words, rng);
  if (next.lives > 0 && next.surprise <= 0) next = surprise(next, words, rng);
  return next;
}

const patch = (s: FallState, d: Drop): FallState => ({ ...s, drops: s.drops.map((x) => (x.key === d.key ? d : x)) });

function advance(s: FallState, d: Drop, tile: number): FallState {
  const used = [...d.used, tile];
  if (used.length < d.letters.length) return { ...patch(s, { ...d, used }), active: d.key };
  return { ...s, ...hit(s, true), drops: s.drops.filter((x) => x.key !== d.key), cleared: s.cleared + 1, active: null, last: { word: d.word, ok: true, lane: d.lane, y: d.y } };
}
const slip = (s: FallState, d: Drop | undefined): FallState => (d ? { ...patch(s, { ...d, y: d.y + SLIP }), slips: s.slips + 1 } : s);
const freeTile = (d: Drop, ch: string) => d.tiles.findIndex((t, i) => t === ch && !d.used.includes(i));

/** Bấm một chữ rời của từ đang chọn. */
export function tapTile(s: FallState, tile: number): FallState {
  const d = targetOf(s);
  if (s.lives <= 0 || !d || d.used.includes(tile) || !(tile in d.tiles)) return s;
  return d.tiles[tile] === d.letters[d.used.length] ? advance(s, d, tile) : slip({ ...s, active: d.key }, d);
}

/**
 * Gõ bàn phím: chưa gõ dở từ nào thì chọn từ thấp nhất bắt đầu bằng chữ đó. Đang gõ dở mà lệch thì thử chuyển sang
 * từ khác có cùng phần đầu (hai từ cùng bắt đầu bằng "co"), không có thì mới tính là sai.
 */
export function typeFall(s: FallState, key: string): FallState {
  const ch = key.toLowerCase();
  if (s.lives <= 0 || !s.drops.length) return s;
  const cur = s.drops.find((d) => d.key === s.active && d.used.length > 0);
  if (cur && cur.letters[cur.used.length] === ch) return advance(s, cur, freeTile(cur, ch));
  const prefix = (cur ? typedText(cur) : "") + ch;
  const other = lowest(s.drops.filter((d) => d.key !== cur?.key && d.letters.startsWith(prefix)));
  if (!other) return slip(s, cur ?? targetOf(s));
  let next = cur ? patch(s, { ...cur, used: [] }) : s;
  let d: Drop = { ...other, used: [] };
  for (const c of prefix.slice(0, -1)) d = { ...d, used: [...d.used, freeTile(d, c)] };
  next = patch(next, d);
  return advance(next, d, freeTile(d, ch));
}

/** Bỏ phần đang gõ dở để chuyển sang từ khác. */
export function release(s: FallState): FallState {
  const d = s.drops.find((x) => x.key === s.active);
  return d ? { ...patch(s, { ...d, used: [] }), active: null } : s;
}
export const choose = (s: FallState, key: number): FallState => (s.drops.some((d) => d.key === key) ? { ...s, active: key } : s);
