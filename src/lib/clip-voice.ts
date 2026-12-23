/**
 * Đọc một từ hoặc một câu bằng tệp dựng sẵn nếu gói âm thanh có đúng chữ đó (từ trong kho và câu ví dụ đầu).
 * Nơi gọi chỉ cần đưa chữ; không có tệp thì `useSpeech` dùng giọng của thiết bị.
 */
import { fetchAudioIndex, loadClip } from "./audio-pack";
import { registerPlayback } from "./playback";
import { exampleClip, wordClip } from "./vocab/audio";

let files: Record<string, number> | null = null;
let audio: HTMLAudioElement | null = null;
let turn = 0;

/** Nạp danh sách tệp một lần; trả về false khi chưa có gói âm thanh. */
export async function loadClipList(): Promise<boolean> {
  files ??= (await fetchAudioIndex())?.files ?? null;
  return !!files;
}

/** Mã tệp dựng sẵn của đoạn chữ, nếu gói có. */
export function clipOf(text: string): string | undefined {
  return files ? [wordClip(text), exampleClip(text)].find((c) => Object.hasOwn(files!, c.key))?.key : undefined;
}

function stop() {
  turn += 1;
  audio?.pause();
}

/** Phát tệp; trả về false khi không phát được (mất mạng mà chưa tải, trình duyệt chặn) để nơi gọi dùng giọng thiết bị. */
export async function playKey(key: string, slow: boolean): Promise<boolean> {
  registerPlayback(stop);
  const my = ++turn;
  try {
    const url = await loadClip(key);
    if (my !== turn) return true; // đã bấm nghe câu khác
    audio ??= new Audio();
    audio.src = url;
    audio.preservesPitch = true;
    audio.playbackRate = slow ? 0.7 : 1;
    await audio.play();
    return true;
  } catch {
    return my !== turn;
  }
}
