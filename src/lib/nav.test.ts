import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { FOCUS_PATHS, NAV, isActive, isFocusPage } from "./nav";

describe("nav", () => {
  it("đường dẫn có dấu / ở cuối (khớp trailingSlash) và không trùng", () => {
    for (const n of NAV) expect(n.href.endsWith("/")).toBe(true);
    expect(new Set(NAV.map((n) => n.href)).size).toBe(NAV.length);
  });
  it("màn học ẩn điều hướng, trang chính thì không; đường dẫn đều có trang thật", () => {
    expect(isFocusPage("/tu-vung/hoc")).toBe(true);
    for (const n of NAV) expect(isFocusPage(n.href)).toBe(false);
    for (const p of FOCUS_PATHS) expect(existsSync(`src/app${p}page.tsx`), p).toBe(true);
  });
  it("trang chủ chỉ sáng ở /", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/tu-vung/", "/")).toBe(false);
    expect(isActive("/tu-vung", "/tu-vung/")).toBe(true);
    expect(isActive("/tu-vung/abc/", "/tu-vung/")).toBe(true);
  });
});
