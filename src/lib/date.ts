/** Ngày theo giờ địa phương dạng YYYY-MM-DD, dùng làm khóa nhật ký học. */
export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Số ngày liên tiếp có học, tính lùi từ hôm nay; hôm nay chưa học thì chuỗi vẫn giữ nếu hôm qua có học. */
export function streak(days: Iterable<string>, today: Date = new Date()): number {
  const set = new Set(days);
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!set.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let n = 0;
  while (set.has(dayKey(cursor))) {
    n++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return n;
}
