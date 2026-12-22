import type { z } from "zod";
import type { Stage } from "./schema";

/** Một lỗi nội dung: tệp, vị trí và lý do bằng tiếng Việt. */
export interface ContentIssue {
  file: string;
  where: string;
  message: string;
  /** "warning": in ra nhưng không chặn CI (dùng khi đã biết và có kế hoạch sửa). Mặc định là lỗi. */
  level?: "warning";
}

/** Kiểm tra dữ liệu bằng schema Zod, đổi lỗi thành danh sách dễ đọc. */
export function schemaIssues<T>(file: string, schema: z.ZodType<T>, data: unknown): { value?: T; issues: ContentIssue[] } {
  const r = schema.safeParse(data);
  if (r.success) return { value: r.data, issues: [] };
  return {
    issues: r.error.issues.map((i) => ({ file, where: i.path.join(".") || "(gốc)", message: i.message })),
  };
}

/** Các giá trị xuất hiện hơn một lần (so sánh sau khi chuẩn hóa). */
export function duplicates<T>(items: T[], key: (t: T) => string, normalize = (s: string) => s.trim().toLowerCase()): string[] {
  const seen = new Map<string, number>();
  for (const it of items) {
    const k = normalize(key(it));
    seen.set(k, (seen.get(k) ?? 0) + 1);
  }
  return [...seen].filter(([, n]) => n > 1).map(([k]) => k);
}

/** Chặng phải liền nhau về điểm, thứ tự 1..n, mã không trùng. */
export function stageIssues(file: string, stages: Stage[]): ContentIssue[] {
  const out: ContentIssue[] = [];
  for (const d of duplicates(stages, (s) => s.id)) out.push({ file, where: d, message: "mã chặng bị trùng" });
  const sorted = [...stages].sort((a, b) => a.order - b.order);
  sorted.forEach((s, i) => {
    if (s.order !== i + 1) out.push({ file, where: s.id, message: `thứ tự phải là ${i + 1}` });
    if (s.scoreFrom >= s.scoreTo) out.push({ file, where: s.id, message: "scoreFrom phải nhỏ hơn scoreTo" });
    const prev = sorted[i - 1];
    if (prev && prev.scoreTo !== s.scoreFrom) out.push({ file, where: s.id, message: `điểm đầu phải bằng điểm cuối của chặng trước (${prev.scoreTo})` });
  });
  if (sorted[0] && sorted[0].scoreFrom !== 0) out.push({ file, where: sorted[0].id, message: "chặng đầu phải bắt đầu từ 0" });
  return out;
}
