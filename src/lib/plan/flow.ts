/** Mạch "Học hôm nay": đi lần lượt qua các việc trong ngày. Hàm thuần. */
import type { Skill } from "@/lib/skills";

export type StepId = "mistakes" | Skill;
export interface Step {
  id: StepId;
  name: string;
  /** Nội dung cụ thể: "12 thẻ cần ôn", "Bài mới: ..." */
  text: string;
  href: string;
  /** Số phút còn lại của việc này. */
  minutes: number;
  done: boolean;
}

export const FLOW_PARAM = "hom-nay";
/** Gắn dấu "đang học theo mạch" vào đường dẫn, để màn cuối lượt biết mà dẫn sang việc kế tiếp. */
export const withFlow = (href: string) => `${href}${href.includes("?") ? "&" : "?"}${FLOW_PARAM}=1`;

export const firstStep = <T extends Step>(steps: readonly T[]): T | undefined => steps.find((s) => !s.done);

/**
 * Việc kế tiếp khi vừa xong một lượt của `current`. Ngữ pháp, nghe, đọc chưa đủ câu thì làm thêm một lượt. Từ vựng và
 * câu sai thì luôn đi tiếp: thẻ vừa học đến hạn lại sau vài phút, đứng chờ sẽ không bao giờ hết. Các thẻ đó được hỏi
 * lại một lần ở cuối, sau khi đã qua các việc khác.
 */
export function nextStep<T extends Step>(steps: readonly T[], current: StepId): T | undefined {
  const at = steps.findIndex((s) => s.id === current);
  const same = steps[at];
  if (same && !same.done && current !== "vocab" && current !== "mistakes") return same;
  return firstStep([...steps.slice(at + 1), ...steps.slice(0, Math.max(0, at))]);
}
