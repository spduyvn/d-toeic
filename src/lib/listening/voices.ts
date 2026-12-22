/**
 * Giọng đọc dùng trong nội dung nghe. Nội dung chỉ ghi mã trung tính (us-f1...), bảng này nối mã đó
 * với giọng Kokoro dùng lúc dựng âm thanh. Đổi giọng Kokoro thì mã tệp âm thanh đổi theo và phải dựng lại.
 * Kokoro chỉ có giọng Mỹ và Anh; giọng Úc và Canada chưa có bản offline nên chưa dùng.
 */
export type Accent = "us" | "uk";

export interface Voice {
  engine: string;
  accent: Accent;
  gender: "f" | "m";
  label: string;
}

export const VOICES = {
  "us-f1": { engine: "af_heart", accent: "us", gender: "f", label: "Nữ, Mỹ" },
  "us-f2": { engine: "af_bella", accent: "us", gender: "f", label: "Nữ, Mỹ" },
  "us-m1": { engine: "am_michael", accent: "us", gender: "m", label: "Nam, Mỹ" },
  "us-m2": { engine: "am_fenrir", accent: "us", gender: "m", label: "Nam, Mỹ" },
  "uk-f1": { engine: "bf_emma", accent: "uk", gender: "f", label: "Nữ, Anh" },
  "uk-f2": { engine: "bf_isabella", accent: "uk", gender: "f", label: "Nữ, Anh" },
  "uk-m1": { engine: "bm_george", accent: "uk", gender: "m", label: "Nam, Anh" },
  "uk-m2": { engine: "bm_fable", accent: "uk", gender: "m", label: "Nam, Anh" },
} as const satisfies Record<string, Voice>;

export type VoiceId = keyof typeof VOICES;
export const VOICE_IDS = Object.keys(VOICES) as [VoiceId, ...VoiceId[]];
