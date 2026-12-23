import { describe, expect, it } from "vitest";
import { buildExamUnits, paperFromUnits } from "@/lib/exam/paper";
import { answerItemId, BANK } from "@/lib/placement/bank";
import { mistakeItem } from "./items";
import { applyAnswer, dayStart, dueMistakes, INTERVALS, mistakeKind, mistakePlan, reasonCounts, reasonsFor, rebuildMistakes, REVIEWS_PER_DAY, reviewMinutes, type MistakeRow } from "./schedule";

const at = (day: number, hour = 9) => new Date(2026, 11, day, hour).getTime();
const ans = (day: number, correct: boolean, itemId = "p5-office-05", source = "part5", hour = 9) => ({ source, itemId, correct, at: at(day, hour) });
const run = (...list: ReturnType<typeof ans>[]) => list.reduce<MistakeRow | undefined>((r, a) => applyAnswer(r, a), undefined);

describe("loại câu vào sổ lỗi", () => {
  it("nhận câu luyện, đề thi và bài kiểm tra; bỏ từ vựng, chép chính tả, phát âm", () => {
    expect(mistakeKind("grammar", "bi-dong-01")).toBe("grammar");
    expect(mistakeKind("exam", "p7-office-1-2")).toBe("part7");
    expect(mistakeKind("test", "p2-01")).toBe("part2");
    expect(mistakeKind("test", "contract")).toBeNull();
    expect(mistakeKind("vocab", "contract")).toBeNull();
    expect(mistakeKind("dictation", "p2-01:q")).toBeNull();
    expect(mistakeKind("pronunciation", "p2-01")).toBeNull();
  });
  it("lý do sai hợp với loại câu", () => {
    expect(reasonsFor("part2")).toEqual(["tu", "nghe", "au"]);
    expect(reasonsFor("part7")).toEqual(["tu", "ngu-phap", "au"]);
  });
});

describe("lịch hỏi lại", () => {
  it("đúng khi chưa từng sai thì không vào sổ", () => {
    expect(run(ans(1, true))).toBeUndefined();
  });
  it("sai rồi đúng ở các mốc 1, 3, 7, 21 ngày thì ra khỏi sổ", () => {
    let r = run(ans(1, false, undefined, undefined, 23))!;
    let day = 1;
    for (const [i, gap] of INTERVALS.entries()) {
      expect(r).toMatchObject({ status: "open", step: i });
      expect(r.due).toBe(at(day + gap, 0));
      day += gap;
      r = applyAnswer(r, ans(day, true, undefined, undefined, 0))!;
    }
    expect(r).toMatchObject({ status: "done", wrong: 1 });
    expect(applyAnswer(r, ans(day + 1, true))).toBe(r);
  });
  it("đúng trước hạn không tính là đã ôn", () => {
    const r = run(ans(1, false))!;
    expect(applyAnswer(r, ans(1, true, undefined, undefined, 20))).toBe(r);
    const s = applyAnswer(r, ans(2, true))!;
    expect(applyAnswer(s, ans(3, true))).toBe(s);
  });
  it("sai lại thì về mốc đầu, kể cả câu đã ra khỏi sổ; giữ lý do cũ nếu không chọn lại", () => {
    const r = applyAnswer({ ...run(ans(1, false), ans(2, true))!, reason: "tu" }, ans(5, false))!;
    expect(r).toMatchObject({ step: 0, wrong: 2, due: at(6, 0), addedAt: at(1), reason: "tu", reviewedAt: at(5) });
    const back = applyAnswer({ ...r, status: "done", step: 4 }, { ...ans(9, false), reason: "au" })!;
    expect(back).toMatchObject({ status: "open", step: 0, reason: "au" });
  });
  it("cộng ngày theo lịch qua cuối tháng", () => {
    expect(dayStart(at(31, 23), 1)).toBe(new Date(2027, 0, 1).getTime());
  });
});

describe("kế hoạch ôn", () => {
  const row = (itemId: string, due: number, o: Partial<MistakeRow> = {}): MistakeRow => ({ itemId, kind: "part5", status: "open", step: 0, due, addedAt: 0, lastWrongAt: 0, wrong: 1, ...o });
  it("lấy câu đến hạn, câu cùng bài đi liền nhau", () => {
    const rows = [
      row("p7-a-1-1", at(1), { kind: "part7" }),
      row("p5-x", at(2)),
      row("p7-a-1-3", at(3), { kind: "part7" }),
      row("sau", at(20)),
      row("xong", at(1), { status: "done" }),
    ];
    expect(dueMistakes(rows, at(10)).map((r) => r.itemId)).toEqual(["p7-a-1-1", "p7-a-1-3", "p5-x"]);
  });
  it("mỗi ngày tối đa một phần, trừ câu đã ôn hôm nay", () => {
    const rows = [...Array(20)].map((_, i) => row(`p5-${i}`, at(1)));
    expect(mistakePlan(rows, at(5)).today).toHaveLength(REVIEWS_PER_DAY);
    const some = rows.map((r, i) => (i < 4 ? { ...r, due: at(8, 0), reviewedAt: at(5, 7) } : r));
    const p = mistakePlan(some, at(5));
    expect(p.reviewed).toHaveLength(4);
    expect(p.due).toHaveLength(16);
    expect(p.today).toHaveLength(REVIEWS_PER_DAY - 4);
    expect(reviewMinutes(p.today)).toBe(6);
  });
  it("đếm lý do sai của câu còn trong sổ", () => {
    expect(reasonCounts([row("a", 0, { reason: "tu" }), row("b", 0, { reason: "au" }), row("c", 0, { reason: "au" }), row("d", 0, { reason: "tu", status: "done" }), row("e", 0)])).toEqual([
      { reason: "au", count: 2 },
      { reason: "tu", count: 1 },
    ]);
  });
});

describe("dựng sổ từ nhật ký cũ", () => {
  it("phát lại theo thời gian dù nhật ký không theo thứ tự", () => {
    const [r] = rebuildMistakes([ans(2, true), ans(1, false), { ...ans(1, false, "contract"), source: "vocab" }], []);
    expect(r).toMatchObject({ itemId: "p5-office-05", step: 1, due: at(5, 0) });
  });
  it("câu bỏ trống trong đề thi không vào sổ, kể cả khi nộp sau lúc hết giờ", () => {
    const log = ["p1-a", "p1-b", "p1-c"].map((itemId, i) => ({ id: i + 1, source: "exam", itemId, correct: itemId === "p1-c", at: at(3, 12) }));
    const exams: Parameters<typeof rebuildMistakes>[1] = [{ finishedAt: at(1), answers: { 2: 0 } }, { finishedAt: at(3, 11), answers: { 1: 2, 3: 0 } }, { answers: {} }];
    expect(rebuildMistakes(log, exams).map((r) => r.itemId)).toEqual(["p1-a"]);
    // Lượt thi đã bị xóa: không biết câu nào bỏ trống thì giữ hết câu sai
    expect(rebuildMistakes(log, []).map((r) => r.itemId)).toEqual(["p1-a", "p1-b"]);
  });
});

describe("nội dung của câu trong sổ", () => {
  it("mọi câu của ngân hàng và đề thi đều tra được theo mã đã lưu", () => {
    for (const b of BANK) {
      if (b.id.startsWith("w:")) continue;
      expect(mistakeItem(answerItemId(b.id))?.bankId, b.id).toBe(b.id);
    }
    for (const q of paperFromUnits(buildExamUnits(3), 3).questions) {
      const it = mistakeItem(q.qid);
      expect(it, q.qid).toBeDefined();
      expect(mistakeKind("exam", q.qid)).toBe(`part${q.part}`);
      expect(it!.why).toBe(q.why);
    }
    expect(mistakeItem("bi-dong-01")?.bankId).toBe("g:bi-dong:bi-dong-01");
    expect(mistakeItem("khong-co")).toBeUndefined();
  });
});
