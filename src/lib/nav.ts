import type { IconName } from "./icons";

/** Các trang chính của app, theo thứ tự hiển thị. `mobile` là có trên thanh dưới ở màn hình hẹp. */
export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  mobile: boolean;
  /** `false`: không đặt icon ở thanh trên của màn hình hẹp (hết chỗ ở 360px); trang Hôm nay có lối vào. */
  header?: boolean;
  /** Mốc làm việc sẽ có nội dung thật (để trang tạm ghi rõ). */
  milestone: number;
  blurb: string;
}

export const NAV: NavItem[] = [
  { href: "/", label: "Hôm nay", icon: "today", mobile: true, milestone: 6, blurb: "Việc cần học hôm nay: từ mới, ôn tập, một bài ngữ pháp, một bài nghe, một bài đọc." },
  { href: "/tu-vung/", label: "Từ vựng", icon: "vocab", mobile: true, milestone: 2, blurb: "Kho từ theo chặng, ôn ngắt quãng FSRS và bảy kiểu câu hỏi." },
  { href: "/ngu-phap/", label: "Ngữ pháp", icon: "grammar", mobile: true, milestone: 3, blurb: "Bài học từng chủ điểm, bài tập và liên kết với Part 5/6." },
  { href: "/nghe/", label: "Nghe", icon: "listening", mobile: true, milestone: 4, blurb: "Part 1-4 với âm thanh dựng sẵn, chép chính tả, nghe lại từng câu." },
  { href: "/doc/", label: "Đọc", icon: "reading", mobile: true, milestone: 5, blurb: "Part 5-7, đếm giờ theo chuẩn từng part, mẹo làm bài." },
  { href: "/so-loi/", label: "Sổ lỗi sai", icon: "mistakes", mobile: false, header: false, milestone: 8, blurb: "Câu làm sai được hỏi lại sau 1, 3, 7 rồi 21 ngày." },
  { href: "/thi-thu/", label: "Thi thử", icon: "timer", mobile: false, milestone: 5, blurb: "Đề 200 câu, 2 tiếng, ước lượng điểm Nghe và Đọc." },
  { href: "/tien-do/", label: "Tiến độ", icon: "progress", mobile: false, milestone: 6, blurb: "Chuỗi ngày, điểm dự đoán, điểm yếu theo part và chủ điểm." },
  { href: "/cai-dat/", label: "Cài đặt", icon: "settings", mobile: false, milestone: 1, blurb: "Giao diện, thời gian học, sao lưu và dữ liệu offline." },
];

/** Màn học và làm bài: ẩn điều hướng chính để tập trung, màn tự có thanh trên với nút thoát. */
export const FOCUS_PATHS = ["/tu-vung/hoc/", "/tu-vung/tro-choi/choi/", "/tu-vung/tro-choi/dau/", "/ngu-phap/luyen/", "/nghe/luyen/", "/doc/luyen/", "/phat-am/luyen/", "/so-loi/on/", "/thi-thu/lam/", "/tien-do/xep-lop/", "/tien-do/kiem-tra/"];

export function isFocusPage(pathname: string): boolean {
  return FOCUS_PATHS.includes(pathname.endsWith("/") ? pathname : `${pathname}/`);
}

export function isActive(pathname: string, href: string): boolean {
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return href === "/" ? p === "/" : p.startsWith(href);
}
