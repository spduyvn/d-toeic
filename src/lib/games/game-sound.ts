/** Âm thanh ngắn của game, tạo bằng Web Audio nên không cần tệp. Lỗi âm thanh không bao giờ làm hỏng ván chơi. */
export type GameSound = "right" | "wrong" | "nitro" | "tick" | "go" | "win" | "lose" | "buff" | "debuff";

/** [tần số Hz, bắt đầu giây, dài giây] */
const NOTES: Record<GameSound, { type: OscillatorType; notes: [number, number, number][] }> = {
  right: { type: "triangle", notes: [[660, 0, 0.07], [880, 0.06, 0.1]] },
  wrong: { type: "sawtooth", notes: [[180, 0, 0.12], [130, 0.1, 0.16]] },
  nitro: { type: "triangle", notes: [[660, 0, 0.06], [880, 0.05, 0.06], [1175, 0.1, 0.14]] },
  tick: { type: "square", notes: [[440, 0, 0.09]] },
  go: { type: "square", notes: [[880, 0, 0.25]] },
  buff: { type: "square", notes: [[523, 0, 0.06], [784, 0.06, 0.06], [1047, 0.12, 0.06], [1568, 0.18, 0.18]] },
  debuff: { type: "sawtooth", notes: [[440, 0, 0.1], [349, 0.1, 0.1], [233, 0.2, 0.24]] },
  win: { type: "triangle", notes: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.3]] },
  lose: { type: "triangle", notes: [[392, 0, 0.18], [330, 0.18, 0.18], [262, 0.36, 0.35]] },
};
const VIBRATE: Partial<Record<GameSound, number>> = { right: 15, wrong: 60 };

let ctx: AudioContext | null = null;

export function playGameSound(name: GameSound): void {
  try {
    const ms = VIBRATE[name];
    if (ms) navigator.vibrate?.(ms);
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    const { type, notes } = NOTES[name];
    for (const [hz, at, len] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + at;
      osc.type = type;
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + len);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + len);
    }
  } catch {
    // Trình duyệt chặn âm thanh hoặc không hỗ trợ: chơi tiếp không tiếng
  }
}
