"use client";

import { useCallback, useEffect, useState } from "react";
import { useSettings } from "@/components/settings-provider";
import { clipOf, loadClipList, playKey } from "@/lib/clip-voice";
import { stopPlayback } from "@/lib/playback";
import { canSpeak, englishVoices, speak, stopSpeaking } from "@/lib/speech";

/**
 * Đọc từ và câu tiếng Anh. Chọn giọng Mỹ (mặc định) thì ưu tiên tệp dựng sẵn; chữ không có tệp, giọng khác,
 * hoặc đang offline mà chưa tải gói thì dùng giọng của thiết bị.
 * `available`: máy có giọng tiếng Anh. `canSay(chữ)`: đọc được chữ này, bằng cách nào cũng được.
 */
export function useSpeech() {
  const { settings } = useSettings();
  const [ready, setReady] = useState(false);
  const [clips, setClips] = useState(false);
  useEffect(() => {
    let alive = true;
    void loadClipList().then((ok) => alive && setClips(ok));
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!canSpeak()) return;
    const check = () => setReady(englishVoices().length > 0);
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", check);
  }, []);
  const say = useCallback((text: string, slow = false) => {
    stopPlayback();
    stopSpeaking();
    const device = () => void speak(text, { slow, accent: settings.accent });
    const key = settings.accent === "us" || !ready ? clipOf(text) : undefined;
    if (key) void playKey(key, slow).then((ok) => ok || device());
    else device();
  }, [settings.accent, ready]);
  const canSay = useCallback((text: string) => ready || (clips && !!clipOf(text)), [ready, clips]);
  return { available: ready, canSay, say };
}
