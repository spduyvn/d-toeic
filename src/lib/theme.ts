import type { Settings } from "./settings";

/** Khóa localStorage nhỏ chỉ để script đầu trang tô đúng màu trước khi IndexedDB kịp đọc. */
export const THEME_MIRROR_KEY = "d-toeic:theme";

/** Script chạy trước khi vẽ trang, tránh nháy trắng ở chế độ tối. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_MIRROR_KEY}")||"system";var m=localStorage.getItem("${THEME_MIRROR_KEY}:motion")||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var c=document.documentElement.classList;c.toggle("dark",d);c.toggle("motion-off",m==="on");c.toggle("motion-on",m==="off");}catch(e){}})();`;

export function applyTheme(s: Pick<Settings, "theme" | "reducedMotion">): void {
  const root = document.documentElement;
  const dark = s.theme === "dark" || (s.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", dark);
  // reducedMotion "on" = giảm chuyển động; "off" = luôn có chuyển động.
  root.classList.toggle("motion-off", s.reducedMotion === "on");
  root.classList.toggle("motion-on", s.reducedMotion === "off");
  try {
    localStorage.setItem(THEME_MIRROR_KEY, s.theme);
    localStorage.setItem(`${THEME_MIRROR_KEY}:motion`, s.reducedMotion);
  } catch {
    /* bỏ qua khi không có localStorage */
  }
}
