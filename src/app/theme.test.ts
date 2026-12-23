import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");

/** Đọc các biến màu trong khối `selector { ... }` của globals.css. */
function tokens(selector: string): Record<string, string> {
  const block = css.match(new RegExp(`^${selector.replace(".", "\\.")} \\{([^}]*)\\}`, "m"))?.[1] ?? "";
  return Object.fromEntries([...block.matchAll(/--([a-z]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe.each([
  ["sáng", ":root"],
  ["tối", ":root.dark"],
])("màu nền %s", (_, selector) => {
  const t = tokens(selector);
  it("chữ và màu kỹ năng đạt tương phản 4,5:1 trên mọi nền", () => {
    for (const fg of ["ink", "soft", "muted", "vocab", "grammar", "listening", "reading"])
      for (const bg of ["canvas", "surface", "track"]) expect(contrast(t[fg], t[bg]), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
  });
});

describe.each([
  ["sáng", ":root"],
  ["tối", ":root.dark"],
])("viền nền %s", (_, selector) => {
  const t = tokens(selector);
  it("viền ô nhập và phương án đạt 3:1 trên nền trang và nền thẻ", () => {
    for (const bg of ["canvas", "surface"]) expect(contrast(t.edge, t[bg]), bg).toBeGreaterThanOrEqual(3);
  });
});

describe("phông", () => {
  it("mọi tệp phông khai báo trong CSS đều có thật", () => {
    const files = [...css.matchAll(/url\("\.\/(fonts\/[^"]+)"\)/g)].map((m) => m[1]);
    expect(files.length).toBe(12);
    for (const f of files) expect(readFileSync(`src/app/${f}`).length).toBeGreaterThan(500);
  });
});
