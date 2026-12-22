import { describe, expect, it } from "vitest";
import { dayKey, streak } from "./date";

describe("dayKey", () => {
  it("định dạng theo giờ địa phương, có số 0 đứng trước", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("streak", () => {
  const today = new Date(2026, 11, 22, 10);
  it("đếm các ngày liên tiếp tới hôm nay", () => {
    expect(streak(["2026-12-22", "2026-12-21", "2026-12-20", "2026-12-18"], today)).toBe(3);
  });
  it("hôm nay chưa học vẫn giữ chuỗi của hôm qua", () => {
    expect(streak(["2026-12-21", "2026-12-20"], today)).toBe(2);
  });
  it("bỏ cách một ngày thì chuỗi về 0", () => {
    expect(streak(["2026-12-20"], today)).toBe(0);
  });
  it("qua ranh giới tháng", () => {
    expect(streak(["2027-01-01", "2026-12-31"], new Date(2027, 0, 1))).toBe(2);
  });
});
