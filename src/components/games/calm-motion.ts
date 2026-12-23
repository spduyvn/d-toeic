/** Người dùng muốn giảm chuyển động (hệ thống hoặc cài đặt của app). */
export function calmMotion(): boolean {
  const root = document.documentElement.classList;
  return root.contains("motion-off") || (!root.contains("motion-on") && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
