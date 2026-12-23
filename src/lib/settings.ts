import { z } from "zod";
import { MAP_IDS, RACER_IDS } from "./games/racers";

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
  /** Mục tiêu số câu trả lời mỗi ngày. */
  dailyGoal: z.number().int().min(5).max(300).default(20),
  /** Số từ mới tối đa mỗi ngày. */
  newPerDay: z.number().int().min(0).max(50).default(10),
  /** Ngày thi (YYYY-MM-DD), rỗng là chưa đặt. Có ngày thi thì số từ mới chia theo ngày thi (lib/plan/exam-date.ts). */
  examDate: z.union([z.literal(""), z.iso.date()]).default(""),
  /** Tỉ lệ nhớ mục tiêu của lịch ôn (FSRS). */
  retention: z.number().min(0.7).max(0.97).default(0.9),
  /** Chặng đang học: bài xếp lớp đặt chặng đầu, qua bài kiểm tra cuối chặng thì lên chặng sau. */
  stage: z.number().int().min(1).max(4).default(1),
  /** Tự đọc từ khi hiện câu nghe và khi lật thẻ. */
  autoSpeak: z.boolean().default(true),
  /** Bản dịch của câu tiếng Anh: bấm mới hiện, luôn hiện, hoặc ẩn cả nút dịch. Chạm từng từ để tra thì lúc nào cũng được. */
  translation: z.enum(["tap", "always", "off"]).default("tap"),
  /** Phát bài nghe chậm lại (0,75 lần) để luyện. */
  slowAudio: z.boolean().default(false),
  /** Bấm giờ trong mini game (tắt thì kỷ lục chỉ tính số từ đúng). */
  gameTimer: z.boolean().default(true),
  /** Âm thanh và rung trong game. */
  gameSound: z.boolean().default(true),
  /** Tay đua và đường đua đã chọn. */
  racer: z.enum(RACER_IDS).default("ti"),
  raceMap: z.enum(MAP_IDS).default("saigon"),
  /** Tên in trên giấy chứng nhận qua chặng (chỉ lưu trên máy). */
  learnerName: z.string().max(60).default(""),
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
