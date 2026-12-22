import { ICON_PATHS, type IconName } from "@/lib/icons";

/** Icon nét, màu theo chữ. Mặc định là trang trí; đặt `label` khi icon mang nghĩa mà cạnh đó không có chữ. */
export function Icon({ name, className = "size-5", label }: { name: IconName; className?: string; label?: string }) {
  const filled = name === "play" || name === "stop";
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      focusable="false"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
