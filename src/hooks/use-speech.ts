"use client";

import { useCallback, useEffect, useState } from "react";
import { useSettings } from "@/components/settings-provider";
import { stopPlayback } from "@/lib/playback";
import { canSpeak, englishVoices, speak } from "@/lib/speech";

/** Có giọng tiếng Anh trên máy không (danh sách giọng nạp bất đồng bộ), và hàm đọc theo giọng đã chọn. */
export function useSpeech() {
  const { settings } = useSettings();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!canSpeak()) return;
    const check = () => setReady(englishVoices().length > 0);
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", check);
  }, []);
  const say = useCallback((text: string, slow = false) => {
    stopPlayback();
    return speak(text, { slow, accent: settings.accent });
  }, [settings.accent]);
  return { available: ready, say };
}
