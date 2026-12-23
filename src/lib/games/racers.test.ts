import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { parseSettings } from "@/lib/settings";
import { racePositions, RACER_IDS, RACERS, rivalRacer, TUG_REACH, tugShift } from "./racers";

describe("đường đua", () => {
  it("bằng điểm thì ngang nhau, hơn điểm thì ở trước, không bao giờ ra khỏi màn", () => {
    const even = racePositions(50, 50);
    expect(even.me).toBe(even.rival);
    expect(racePositions(60, 50).me - even.me).toBeGreaterThan(4);
    for (const d of [-900, -60, 0, 60, 900]) {
      const p = racePositions(1000 + d, 1000);
      for (const x of [p.me, p.rival]) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(70);
      }
      expect(Math.sign(p.me - p.rival)).toBe(Math.sign(d));
    }
  });
  it("chơi một mình thì mỗi câu đúng xe nhích lên", () => {
    expect(racePositions(10, null).me).toBeGreaterThan(racePositions(0, null).me);
    expect(racePositions(2000, null).me).toBeLessThanOrEqual(70);
  });
  it("kéo co: hơn điểm thì dây về phía mình, không quá giới hạn", () => {
    expect(tugShift(50, 50)).toBe(0);
    expect(tugShift(60, 50)).toBeGreaterThan(1);
    expect(tugShift(50, 60)).toBe(-tugShift(60, 50));
    expect(Math.abs(tugShift(0, 5000))).toBeLessThanOrEqual(TUG_REACH);
    expect(tugShift(30, null)).toBeGreaterThan(tugShift(0, null));
  });
  it("máy luôn đi nhân vật khác, và gặp đủ các nhân vật", () => {
    const rng = seeded(4);
    const met = new Set(Array.from({ length: 60 }, () => rivalRacer("ti", rng)));
    expect([...met].sort()).toEqual(RACER_IDS.filter((r) => r !== "ti").sort());
  });
  it("câu thoại ngắn, vừa bong bóng ở màn 360px", () => {
    for (const id of RACER_IDS) for (const list of Object.values(RACERS[id].lines)) for (const s of list) expect(s.length).toBeLessThanOrEqual(32);
  });
  it("cài đặt cũ hoặc sai vẫn có tay đua mặc định", () => {
    expect(parseSettings({})).toMatchObject({ racer: "ti", raceMap: "saigon", gameSound: true });
    expect(parseSettings({ racer: "khac" }).racer).toBe("ti");
  });
});
