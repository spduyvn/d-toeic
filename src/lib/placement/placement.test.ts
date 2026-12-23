import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { SKILLS } from "@/lib/skills";
import { answerItemId, BANK, bankItem, part5Level } from "./bank";
import { answer, nextItem, PLACEMENT_LENGTH, placementDone, placementResult, stageOfScore, startPlacement, thetaToScore, type PlacementState } from "./adaptive";
import { buildStageTest, gradeStageTest, STAGE_TEST_LENGTH } from "./stage-test";

function run(decide: (level: number, i: number) => boolean, seed = 1, bank = BANK): PlacementState {
  let s = startPlacement();
  const rng = seeded(seed);
  for (let i = 0; !placementDone(s); i += 1) {
    const it = nextItem(s, rng, bank);
    if (!it) throw new Error("hết câu");
    s = answer(s, it, decide(it.level, i));
  }
  return s;
}

describe("ngân hàng câu", () => {
  it("đủ bốn kỹ năng, mọi mức 1-4 có câu từ vựng, mã không trùng", () => {
    for (const k of SKILLS) expect(BANK.some((b) => b.skill === k)).toBe(true);
    for (const l of [1, 2, 3, 4]) expect(BANK.some((b) => b.skill === "vocab" && b.level === l)).toBe(true);
    expect(new Set(BANK.map((b) => b.id)).size).toBe(BANK.length);
  });

  it("đổi mã sang mã câu trả lời", () => {
    expect(answerItemId("t:p3-office-1:2")).toBe("p3-office-1-2");
    expect(answerItemId("p7:p7-office-1:3")).toBe("p7-office-1-3");
    expect(answerItemId("w:abc")).toBe("abc");
    expect(part5Level([])).toBe(2);
    expect(bankItem("w:nope")).toBeUndefined();
  });
});

describe("bài xếp lớp thích ứng", () => {
  it("đủ 24 câu, xoay vòng kỹ năng, không lặp câu hay bài", () => {
    const s = run(() => true);
    expect(s.asked).toHaveLength(PLACEMENT_LENGTH);
    expect(s.asked.map((a) => a.skill).slice(0, 4)).toEqual([...SKILLS]);
    const groups = s.asked.map((a) => a.id.split(":").slice(0, 2).join(":"));
    expect(new Set(groups).size).toBe(groups.length);
  });

  it("đúng hết lên chặng 4, sai hết về chặng 1", () => {
    expect(placementResult(run(() => true)).stage).toBe(4);
    expect(placementResult(run(() => false)).stage).toBe(1);
  });

  it("vững mức 2 nhưng sai mức 3 thì học tiếp chặng 3; vững mức 1 thì chặng 2", () => {
    const r = placementResult(run((level) => level <= 2));
    expect(r.stage).toBe(3);
    expect(placementResult(run((level) => level <= 1)).stage).toBe(2);
    expect(r.bySkill.vocab.total).toBe(6);
  });

  it("vững đến mức k thì vào chặng k + 1, dù ngân hàng nhiều hay ít câu khó", () => {
    const noTalks = BANK.filter((b) => !b.id.startsWith("t:"));
    const fewHard = BANK.filter((b) => b.level <= 2 || b.skill === "vocab" || b.skill === "grammar");
    for (const bank of [BANK, noTalks, fewHard]) {
      for (const k of [0, 1, 2, 3]) {
        for (const seed of [1, 2, 3]) expect(placementResult(run((level) => level <= k, seed, bank)).stage).toBe(k + 1);
      }
    }
  });

  it("câu khó dần khi làm đúng", () => {
    const s = run(() => true);
    expect(s.asked[s.asked.length - 4].level).toBeGreaterThan(s.asked[0].level);
  });

  it("quy đổi năng lực ra điểm và chặng", () => {
    expect([1.2, 2.2, 3.2].map(thetaToScore)).toEqual([250, 400, 550]);
    expect(thetaToScore(0.5)).toBe(50);
    expect(thetaToScore(4.5)).toBe(680);
    expect([stageOfScore(100), stageOfScore(250), stageOfScore(549), stageOfScore(600)]).toEqual([1, 2, 3, 4]);
  });
});

describe("kiểm tra cuối chặng", () => {
  it("30 câu, không vượt mức chặng, dựng lại được theo hạt giống", () => {
    for (const s of [1, 2, 3, 4]) {
      const items = buildStageTest(s, 5);
      expect(items).toHaveLength(STAGE_TEST_LENGTH);
      expect(items.every((i) => i.level <= s)).toBe(true);
    }
    expect(buildStageTest(2, 9).map((i) => i.id)).toEqual(buildStageTest(2, 9).map((i) => i.id));
  });

  it("đạt từ 70%", () => {
    const items = buildStageTest(1, 1);
    expect(gradeStageTest(1, items, items.map((_, i) => i < 21)).passed).toBe(true);
    expect(gradeStageTest(1, items, items.map((_, i) => i < 20)).passed).toBe(false);
    expect(gradeStageTest(1, items, items.map(() => true)).bySkill.vocab).toEqual({ right: 10, total: 10 });
  });
});
