/** Mỗi lúc chỉ một nguồn phát tiếng: trình phát bài nghe đăng ký cách dừng, giọng thiết bị gọi trước khi đọc. */
const stoppers = new Set<() => void>();

export function registerPlayback(stop: () => void): () => void {
  stoppers.add(stop);
  return () => void stoppers.delete(stop);
}

export const stopPlayback = () => stoppers.forEach((s) => s());
