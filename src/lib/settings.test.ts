import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, parseSettings } from "./settings";

describe("parseSettings", () => {
  it("dữ liệu rỗng ra mặc định", () => {
    expect(parseSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS.targetScore).toBe(650);
  });
  it("giữ trường hợp lệ, thay trường sai bằng mặc định", () => {
    const s = parseSettings({ theme: "dark", dailyMinutes: 9999, accent: "uk", extra: 1 });
    expect(s.theme).toBe("dark");
    expect(s.accent).toBe("uk");
    expect(s.dailyMinutes).toBe(DEFAULT_SETTINGS.dailyMinutes);
    expect("extra" in s).toBe(false);
    expect(parseSettings({ examDate: "2027-03-14" }).examDate).toBe("2027-03-14");
    expect(parseSettings({ examDate: "14/3" }).examDate).toBe("");
  });
});
