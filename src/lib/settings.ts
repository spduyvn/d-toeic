import { z } from "zod";

/** Cài đặt của người học. Trường mới luôn có mặc định để dữ liệu cũ vẫn đọc được. */
export const SettingsSchema = z.object({
  theme: z.enum(["system", "light", "dark"]).default("system"),
  /** Số phút học mỗi ngày, dùng cho kế hoạch học theo ngày. */
  dailyMinutes: z.number().int().min(5).max(240).default(30),
  /** Điểm mục tiêu (thang 10-990). */
  targetScore: z.number().int().min(10).max(990).default(650),
  /** Giọng ưu tiên khi nghe. */
  accent: z.enum(["us", "uk", "au", "ca"]).default("us"),
  reducedMotion: z.enum(["system", "on", "off"]).default("system"),
});

export type Settings = z.infer<typeof SettingsSchema>;

export const DEFAULT_SETTINGS: Settings = SettingsSchema.parse({});

/** Đọc cài đặt từ dữ liệu bất kỳ; trường sai kiểu bị thay bằng mặc định thay vì làm hỏng cả cài đặt. */
export function parseSettings(raw: unknown): Settings {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(SettingsSchema.shape) as (keyof Settings)[]) {
    const field = SettingsSchema.shape[key];
    const r = field.safeParse(obj[key]);
    out[key] = r.success ? r.data : DEFAULT_SETTINGS[key];
  }
  return out as Settings;
}
