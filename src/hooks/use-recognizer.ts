"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Phần tối thiểu của Web Speech API (SpeechRecognition) mà app dùng; TypeScript chưa có sẵn kiểu này. */
interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;

function ctor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type RecognizerState = "idle" | "listening" | "error";

const ERRORS: Record<string, string> = {
  "not-allowed": "Trình duyệt chưa cho dùng micro. Bấm biểu tượng ổ khóa cạnh địa chỉ trang để cho phép.",
  "service-not-allowed": "Trình duyệt chưa cho dùng micro. Bấm biểu tượng ổ khóa cạnh địa chỉ trang để cho phép.",
  "no-speech": "Không nghe thấy gì. Nói to và gần micro hơn rồi thử lại.",
  "audio-capture": "Không tìm thấy micro.",
  network: "Nhận dạng giọng nói cần có mạng (trình duyệt gửi âm thanh lên máy chủ nhận dạng).",
};

/**
 * Nhận dạng giọng nói tiếng Anh bằng Web Speech API của trình duyệt (Chrome, Edge, Safari).
 * Lưu ý: Chrome gửi âm thanh lên máy chủ của Google để nhận dạng, nên cần mạng và giao diện phải nói rõ.
 * `listen()` trả về các phương án nhận dạng (tốt nhất trước), mảng rỗng khi không nghe được hoặc lỗi.
 */
export function useRecognizer() {
  // null khi chưa kiểm tra xong (lần vẽ đầu ở máy chủ không có window)
  const [supported, setSupported] = useState<boolean | null>(null);
  const [state, setState] = useState<RecognizerState>("idle");
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);

  useEffect(() => setSupported(ctor() !== null), []);
  useEffect(() => () => rec.current?.abort(), []);

  const listen = useCallback((): Promise<string[]> => {
    const C = ctor();
    if (!C) return Promise.resolve([]);
    rec.current?.abort();
    const r = new C();
    rec.current = r;
    r.lang = "en-US";
    r.interimResults = false;
    r.continuous = false;
    r.maxAlternatives = 5;
    setError(null);
    setState("listening");
    return new Promise((resolve) => {
      let heard: string[] = [];
      r.onresult = (e) => {
        const first = e.results[0];
        heard = Array.from({ length: first.length }, (_, i) => first[i].transcript);
      };
      r.onerror = (e) => {
        if (e.error !== "aborted") setError(ERRORS[e.error] ?? `Lỗi nhận dạng giọng nói (${e.error}).`);
      };
      r.onend = () => {
        if (rec.current === r) rec.current = null;
        setState((s) => (s === "listening" ? "idle" : s));
        resolve(heard);
      };
      try {
        r.start();
      } catch {
        setState("idle");
        resolve([]);
      }
    });
  }, []);

  const stop = useCallback(() => rec.current?.stop(), []);

  return { supported, listening: state === "listening", error, listen, stop };
}
