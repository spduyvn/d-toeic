"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playGameSound } from "@/lib/games/game-sound";
import { calmMotion } from "../calm-motion";
import { useSettings } from "../../settings-provider";
import type { Fx } from "./fx-canvas";

export type Tone = "gold" | "blue" | "red";

const SHAKE = ["none", "translate(-7px,3px)", "translate(6px,-3px)", "translate(-4px,2px)", "translate(2px,0)", "none"];

/** Phần dùng chung của mọi cảnh game: lớp hạt, chữ lớn, tốc độ trôi, rung và phóng cảnh. */
export function useStage() {
  const stage = useRef<HTMLDivElement>(null);
  const fx = useRef<Fx>(null);
  const shaken = useRef(0);
  const [banner, setBanner] = useState<{ id: number; text: string; tone: Tone } | null>(null);
  const actions = useMemo(
    () => ({
      shout: (text: string, tone: Tone) => setBanner((b) => ({ id: (b?.id ?? 0) + 1, text, tone })),
      /** Tốc độ trôi của cảnh; không đặt lại hoạt ảnh nên cảnh không bị giật. */
      speed: (rate: number) => {
        for (const a of stage.current?.getAnimations({ subtree: true }) ?? []) {
          if (a instanceof CSSAnimation && /^race-(scroll|road|spin)$/.test(a.animationName)) a.updatePlaybackRate(rate);
        }
      },
      /** Rung tối đa hai lần mỗi giây để không gây khó chịu khi sai liên tiếp. */
      shake: () => {
        if (calmMotion() || Date.now() - shaken.current < 500) return;
        shaken.current = Date.now();
        stage.current?.animate(SHAKE.map((transform) => ({ transform })), { duration: 380 });
      },
      punch: () => {
        if (!calmMotion()) stage.current?.animate([{ transform: "none" }, { transform: "scale(1.07)" }, { transform: "none" }], { duration: 520, easing: "ease-out" });
      },
    }),
    [],
  );
  return { stage, fx, banner, ...actions };
}

export function Banner({ banner, className = "top-10" }: { banner: { id: number; text: string; tone: Tone } | null; className?: string }) {
  if (!banner) return null;
  return (
    <p key={banner.id} aria-hidden className={`fx-slam fx-${banner.tone} pointer-events-none absolute inset-x-0 z-20 text-center text-4xl font-black italic ${className}`}>
      {banner.text}
    </p>
  );
}

/** Âm thanh theo cài đặt; hàm trả về không đổi giữa các lần vẽ. */
export function useGameSound() {
  const { settings } = useSettings();
  const on = useRef(settings.gameSound);
  useEffect(() => {
    on.current = settings.gameSound;
  });
  return useCallback((name: Parameters<typeof playGameSound>[0]) => {
    if (on.current) playGameSound(name);
  }, []);
}

/** Đếm 3-2-1 rồi về 0 là bắt đầu. */
export function useCountdown(): number {
  const play = useGameSound();
  const [count, setCount] = useState(3);
  useEffect(() => {
    play(count ? "tick" : "go");
    if (!count) return;
    const t = setTimeout(() => setCount(count - 1), 800);
    return () => clearTimeout(t);
  }, [count, play]);
  return count;
}

export function CountdownOverlay({ count }: { count: number }) {
  if (!count) return null;
  return (
    <div aria-hidden className="absolute inset-0 z-20 grid place-items-center bg-black/35">
      <div className="text-center">
        <div className="mx-auto mb-1 flex w-max gap-2 rounded-full bg-black p-2">
          {[3, 2, 1].map((n) => <span key={n} className={`size-5 rounded-full ${count <= n ? "bg-red-500 shadow-[0_0_14px_#ef4444]" : "bg-neutral-700"}`} />)}
        </div>
        <span key={count} className="fx-count fx-gold block text-7xl leading-none font-black italic">{count}</span>
      </div>
    </div>
  );
}
