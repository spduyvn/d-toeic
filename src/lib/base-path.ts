/** Tiền tố đường dẫn khi chạy trên GitHub Pages (/d-toeic); rỗng khi chạy ở máy. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Gắn tiền tố cho đường dẫn tài nguyên tĩnh (không cần cho <Link>, Next tự gắn). */
export function withBase(path: string): string {
  return `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}
