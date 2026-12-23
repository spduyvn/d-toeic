"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadClip } from "@/lib/audio-pack";
import type { Clip } from "@/lib/listening/clip";
import { registerPlayback } from "@/lib/playback";
import { VOICES } from "@/lib/listening/voices";
import { speakAsync, stopSpeaking } from "@/lib/speech";
import { useSettings } from "../settings-provider";

export interface PlayOptions {
  /** Khoảng lặng trước mỗi câu (ms), theo chỉ số câu; mặc định 400 ms. */
  gapBefore?: (i: number) => number;
}

export type PlayerState = "idle" | "playing" | "blocked";

/**
 * Phát lần lượt các câu: ưu tiên tệp dựng sẵn, chưa có tệp (offline mà chưa tải gói) thì đọc bằng giọng
 * của thiết bị. Chế độ chậm dùng playbackRate 0,75 trên cùng tệp nên không cần dựng tệp riêng.
 */
export function usePlayer(o: { normal?: boolean } = {}) {
  const { settings, update } = useSettings();
  // Đề thi thử luôn phát tốc độ thường như đề thật.
  const slow = o.normal ? false : settings.slowAudio;
  const slowRef = useRef(slow);
  const audio = useRef<HTMLAudioElement | null>(null);
  const token = useRef(0);
  const finish = useRef<(() => void) | null>(null);
  const [state, setState] = useState<PlayerState>("idle");
  const [current, setCurrent] = useState<string | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    slowRef.current = slow;
    if (audio.current) audio.current.playbackRate = slow ? 0.75 : 1;
  }, [slow]);

  const stop = useCallback(() => {
    token.current += 1;
    audio.current?.pause();
    stopSpeaking();
    finish.current?.();
    finish.current = null;
    setState("idle");
    setCurrent(null);
  }, []);

  useEffect(() => {
    const off = registerPlayback(stop);
    return () => {
      off();
      stop();
    };
  }, [stop]);

  const playOne = useCallback(async (c: Clip, my: number) => {
    let url: string | null = null;
    try {
      url = await loadClip(c.key);
    } catch {
      url = null;
    }
    if (my !== token.current) return;
    if (!url) {
      setFallback(true);
      await speakAsync(c.text, { accent: VOICES[c.voice].accent, slow: slowRef.current });
      return;
    }
    const el = (audio.current ??= new Audio());
    el.src = url;
    el.preservesPitch = true;
    el.playbackRate = slowRef.current ? 0.75 : 1;
    await new Promise<void>((resolve, reject) => {
      finish.current = resolve;
      el.onended = () => resolve();
      el.onerror = () => reject(new Error("Không phát được tệp âm thanh"));
      el.play().catch(reject);
    });
  }, []);

  const play = useCallback(
    /** Trả về true khi phát hết (kể cả khi phải dùng giọng thiết bị), false khi bị dừng hoặc bị chặn tự phát. */
    async (clips: Clip[], o: PlayOptions = {}): Promise<boolean> => {
      stop();
      const my = ++token.current;
      for (const c of clips) loadClip(c.key).catch(() => {});
      setState("playing");
      try {
        for (let i = 0; i < clips.length; i += 1) {
          const gap = o.gapBefore?.(i) ?? (i ? 400 : 0);
          if (gap) await new Promise((r) => setTimeout(r, gap));
          if (my !== token.current) return false;
          setCurrent(clips[i].key);
          await playOne(clips[i], my);
          if (my !== token.current) return false;
        }
      } catch (e) {
        if (my !== token.current) return false;
        // Trình duyệt chặn tự phát khi chưa có thao tác của người dùng: hiện nút để bấm.
        if (e instanceof DOMException && e.name === "NotAllowedError") {
          setState("blocked");
          setCurrent(null);
          return false;
        }
        setFallback(true);
      }
      if (my !== token.current) return false;
      setState("idle");
      setCurrent(null);
      return true;
    },
    [playOne, stop],
  );

  const toggleSlow = useCallback(() => void update({ slowAudio: !slowRef.current }), [update]);

  return { play, stop, state, playing: state === "playing", current, fallback, slow, toggleSlow };
}

export type Player = ReturnType<typeof usePlayer>;
