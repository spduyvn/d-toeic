/** Bốn kỹ năng của app. Tệp riêng, không kéo theo ngân hàng câu, để trang nào cũng nhập được mà không nặng thêm. */
export const SKILLS = ["vocab", "grammar", "listening", "reading"] as const;
export type Skill = (typeof SKILLS)[number];
export const SKILL_NAMES: Record<Skill, string> = { vocab: "Từ vựng", grammar: "Ngữ pháp", listening: "Nghe", reading: "Đọc" };
