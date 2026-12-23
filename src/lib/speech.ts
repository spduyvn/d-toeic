/**
 * Phát âm bằng Web Speech API của thiết bị. Đây là phương án dự phòng: bài nghe dùng âm thanh dựng sẵn
 * (lib/audio-pack.ts); giọng thiết bị chỉ dùng cho từ vựng và khi chưa tải được tệp âm thanh.
 */
import { splitSentences } from "./listening/clip";
import type { Settings } from "./settings";

const LANG: Record<Settings["accent"], string> = { us: "en-US", uk: "en-GB", au: "en-AU", ca: "en-CA" };

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function englishVoices(): SpeechSynthesisVoice[] {
  if (!canSpeak()) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
}

function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = englishVoices();
  return voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.replace("_", "-") === lang) ?? voices[0];
}

function utterance(text: string, opts: { slow?: boolean; accent?: Settings["accent"] }): SpeechSynthesisUtterance {
  const lang = LANG[opts.accent ?? "us"];
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = opts.slow ? 0.6 : 0.95;
  const voice = pickVoice(lang);
  if (voice) u.voice = voice;
  return u;
}

export function speak(text: string, opts: { slow?: boolean; accent?: Settings["accent"] } = {}): boolean {
  if (!canSpeak()) return false;
  window.speechSynthesis.cancel();
  // Đọc từng câu: Chrome tự ngắt một lượt đọc dài quá chừng 15 giây.
  for (const s of text.split("\n").flatMap(splitSentences)) if (s.trim()) window.speechSynthesis.speak(utterance(s, opts));
  return true;
}

/** Đọc và chờ đọc xong (dùng khi chưa có tệp âm thanh dựng sẵn). Không đọc được thì báo lỗi. */
export function speakAsync(text: string, opts: { slow?: boolean; accent?: Settings["accent"] } = {}): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!canSpeak()) return reject(new Error("Thiết bị không có giọng đọc"));
    const u = utterance(text, opts);
    u.onend = () => resolve();
    u.onerror = (e) => (e.error === "interrupted" || e.error === "canceled" ? resolve() : reject(new Error(e.error)));
    window.speechSynthesis.speak(u);
  });
}

export const stopSpeaking = () => {
  if (canSpeak()) window.speechSynthesis.cancel();
};
