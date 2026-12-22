/**
 * Phát âm bằng Web Speech API của thiết bị. Đây là phương án dự phòng: từ mốc 4 âm thanh dựng sẵn
 * (chạy offline ổn định) sẽ được ưu tiên.
 */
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

export function speak(text: string, opts: { slow?: boolean; accent?: Settings["accent"] } = {}): boolean {
  if (!canSpeak()) return false;
  const lang = LANG[opts.accent ?? "us"];
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = opts.slow ? 0.6 : 0.95;
  const voice = pickVoice(lang);
  if (voice) u.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return true;
}

export const stopSpeaking = () => {
  if (canSpeak()) window.speechSynthesis.cancel();
};
