/**
 * Luật của Sổ lỗi sai: câu làm sai (Part 1-7, bài tập ngữ pháp) được hỏi lại sau 1, 3, 7 rồi 21 ngày.
 * Đúng cả bốn lần, mỗi lần một ngày khác nhau, thì ra khỏi sổ; sai lại thì về mốc đầu.
 * Hàm thuần, không kéo theo ngân hàng câu, nên lớp dữ liệu (nâng cấp CSDL, sao lưu) dùng được.
 */
import { dayKey } from "@/lib/date";

export const MISTAKE_KINDS = ["grammar", "part1", "part2", "part3", "part4", "part5", "part6", "part7"] as const;
export type MistakeKind = (typeof MISTAKE_KINDS)[number];

/** Số ngày chờ trước mỗi lần hỏi lại. */
export const INTERVALS = [1, 3, 7, 21] as const;
/** Số câu ôn tối đa trong kế hoạch một ngày, để lỗi dồn lại không chiếm hết giờ học. */
export const REVIEWS_PER_DAY = 15;

export const REASONS = ["tu", "ngu-phap", "nghe", "au"] as const;
export type Reason = (typeof REASONS)[number];
export const REASON_LABELS: Record<Reason, string> = { tu: "Thiếu từ vựng", "ngu-phap": "Chưa nắm ngữ pháp", nghe: "Nghe không kịp", au: "Đọc ẩu, chọn vội" };

export interface MistakeRow {
  itemId: string;
  kind: MistakeKind;
  status: "open" | "done";
  /** Đã qua mấy mốc ôn (chỉ số trong INTERVALS của lần hỏi tới). */
  step: number;
  /** Đầu ngày được hỏi lại (ms, giờ địa phương). */
  due: number;
  /** Lần đầu vào sổ. */
  addedAt: number;
  /** Lần sai gần nhất. */
  lastWrongAt: number;
  /** Tổng số lần sai. */
  wrong: number;
  /** Lần ôn đúng hạn gần nhất (đúng hay sai). */
  reviewedAt?: number;
  /** Người học tự chọn vì sao sai. */
  reason?: Reason;
}

export interface MistakeAnswer {
  source: string;
  itemId: string;
  correct: boolean;
  at: number;
  reason?: Reason;
}

/** Câu trả lời thuộc loại nào của sổ lỗi; `null` là không vào sổ (từ vựng đã có FSRS, chép chính tả và phát âm luyện riêng). */
export function mistakeKind(source: string, itemId: string): MistakeKind | null {
  if ((MISTAKE_KINDS as readonly string[]).includes(source)) return source as MistakeKind;
  if (source !== "exam" && source !== "test") return null;
  const m = /^p([1-7])-/.exec(itemId);
  return m ? (`part${m[1]}` as MistakeKind) : null;
}

/** Các lý do hợp với loại câu: câu nghe không hỏi ngữ pháp, câu đọc không hỏi nghe. */
export function reasonsFor(kind: MistakeKind): Reason[] {
  const listening = kind === "part1" || kind === "part2" || kind === "part3" || kind === "part4";
  return REASONS.filter((r) => r !== (listening ? "ngu-phap" : "nghe"));
}

/** Đầu ngày địa phương, sau `days` ngày. Cộng theo lịch chứ không theo 24 giờ. */
export function dayStart(at: number, days = 0): number {
  const d = new Date(at);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime();
}

/**
 * Cập nhật sổ theo một câu trả lời. Đúng trước hạn (gặp lại khi luyện tự do) không tính là một lần ôn,
 * vì vừa xem lời giải xong thì đúng cũng chưa chắc đã nhớ. Trả về dòng cũ nếu không có gì đổi.
 */
export function applyAnswer(row: MistakeRow | undefined, a: MistakeAnswer): MistakeRow | undefined {
  const kind = mistakeKind(a.source, a.itemId);
  if (!kind) return row;
  const onTime = row?.status === "open" && a.at >= row.due;
  if (!a.correct) {
    return {
      ...row,
      itemId: a.itemId,
      kind,
      status: "open",
      step: 0,
      due: dayStart(a.at, INTERVALS[0]),
      addedAt: row?.addedAt ?? a.at,
      lastWrongAt: a.at,
      wrong: (row?.wrong ?? 0) + 1,
      ...(onTime && { reviewedAt: a.at }),
      ...(a.reason && { reason: a.reason }),
    };
  }
  if (!row || !onTime) return row;
  const step = row.step + 1;
  if (step >= INTERVALS.length) return { ...row, status: "done", step, reviewedAt: a.at };
  return { ...row, step, due: dayStart(a.at, INTERVALS[step]), reviewedAt: a.at };
}

interface LoggedAnswer extends MistakeAnswer {
  id?: number;
}
interface LoggedExam {
  finishedAt?: number;
  answers?: Record<number, number>;
}

/**
 * Dựng sổ lỗi từ nhật ký cũ (nâng cấp CSDL và nhập bản sao lưu cũ). Câu bỏ trống trong đề thi không phải lỗi:
 * nhật ký ghi 200 câu của một lượt cùng thời điểm và đúng thứ tự, nên vị trí trong nhóm chính là số câu của đề.
 */
export function rebuildMistakes(answers: readonly LoggedAnswer[], exams: readonly LoggedExam[]): MistakeRow[] {
  const sorted = [...answers].sort((a, b) => a.at - b.at || (a.id ?? 0) - (b.id ?? 0));
  const book = new Map<string, MistakeRow>();
  let examAt = -1;
  let n = 0;
  let picked: Record<number, number> | undefined;
  for (const a of sorted) {
    if (a.source === "exam") {
      if (a.at !== examAt) {
        examAt = a.at;
        n = 0;
        // Nộp trễ thì finishedAt là lúc hết giờ, sớm hơn lúc ghi nhật ký: lấy lượt nộp gần nhất trước đó.
        picked = exams.filter((e) => e.finishedAt !== undefined && e.finishedAt <= a.at).sort((x, y) => y.finishedAt! - x.finishedAt!)[0]?.answers;
      }
      n += 1;
      if (picked && picked[n] === undefined) continue;
    }
    const next = applyAnswer(book.get(a.itemId), a);
    if (next) book.set(a.itemId, next);
  }
  return [...book.values()];
}

/** Mã bài chứa câu, để xếp các câu cùng bài nghe hoặc bài đọc cạnh nhau. */
const groupOf = (r: MistakeRow) => (["part3", "part4", "part6", "part7"].includes(r.kind) ? r.itemId.replace(/-\d+$/, "") : r.itemId);

/** Câu đến hạn: quá hạn lâu trước, sai nhiều trước; câu cùng một bài đi liền nhau. */
export function dueMistakes(rows: readonly MistakeRow[], now: number): MistakeRow[] {
  const due = rows.filter((r) => r.status === "open" && r.due <= now).sort((a, b) => a.due - b.due || b.wrong - a.wrong || (a.itemId < b.itemId ? -1 : 1));
  const groups = new Map<string, MistakeRow[]>();
  for (const r of due) groups.set(groupOf(r), [...(groups.get(groupOf(r)) ?? []), r]);
  return [...groups.values()].flat();
}

/** Giây ước tính cho một câu (câu nghe và đọc dài phải nghe, đọc lại cả bài). */
const SECONDS: Record<MistakeKind, number> = { grammar: 25, part1: 35, part2: 35, part3: 80, part4: 80, part5: 30, part6: 45, part7: 90 };
export const reviewMinutes = (rows: readonly MistakeRow[]) => Math.ceil(rows.reduce((s, r) => s + SECONDS[r.kind], 0) / 60);

export interface MistakePlan {
  /** Mọi câu đến hạn, theo thứ tự ôn. */
  due: MistakeRow[];
  /** Phần của kế hoạch hôm nay (đã trừ số câu ôn trong ngày). */
  today: MistakeRow[];
  /** Câu đã ôn trong hôm nay. */
  reviewed: MistakeRow[];
}

export function mistakePlan(rows: readonly MistakeRow[], now: number): MistakePlan {
  const due = dueMistakes(rows, now);
  const key = dayKey(new Date(now));
  const reviewed = rows.filter((r) => r.reviewedAt !== undefined && dayKey(new Date(r.reviewedAt)) === key);
  return { due, today: due.slice(0, Math.max(0, REVIEWS_PER_DAY - reviewed.length)), reviewed };
}

/** Lý do sai nhiều nhất trong các câu còn ở sổ. */
export function reasonCounts(rows: readonly MistakeRow[]): { reason: Reason; count: number }[] {
  return REASONS.map((reason) => ({ reason, count: rows.filter((r) => r.status === "open" && r.reason === reason).length }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);
}
