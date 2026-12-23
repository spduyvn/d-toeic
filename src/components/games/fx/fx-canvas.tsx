"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { addParticles, stepParticles, type Particle } from "@/lib/games/particles";
import { calmMotion } from "../calm-motion";

export interface Fx {
  /** Thêm hạt; hàm nhận kích thước khung (px) để đặt vị trí. */
  emit: (f: (w: number, h: number) => Particle[]) => void;
}

/** Lớp vẽ hạt phủ lên cảnh game. Chỉ chạy vòng vẽ khi còn hạt; khi giảm chuyển động thì không vẽ gì. */
export function FxCanvas({ ref }: { ref: Ref<Fx> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const all = useRef<Particle[]>([]);
  const raf = useRef(0);

  useImperativeHandle(ref, () => {
    const draw = (last: number) => (now: number) => {
      const el = canvas.current;
      const c = el?.getContext("2d");
      if (!el || !c) return;
      all.current = stepParticles(all.current, Math.min(0.05, Math.max(0, now - last) / 1000));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const [w, h] = [el.clientWidth, el.clientHeight];
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      for (const p of all.current) {
        c.globalAlpha = Math.min(1, (p.life / p.max) * 1.6);
        c.fillStyle = c.strokeStyle = p.color;
        if (p.shape === "streak") {
          c.lineWidth = p.size;
          c.lineCap = "round";
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
          c.stroke();
        } else if (p.shape === "paper") {
          c.save();
          c.translate(p.x, p.y);
          c.rotate(p.spin * p.life);
          c.fillRect(-p.size / 2, -p.size, p.size, p.size * 2 * Math.abs(Math.cos(p.spin * p.life)));
          c.restore();
        } else {
          c.globalAlpha *= 0.7;
          c.beginPath();
          c.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.globalAlpha = 1;
      raf.current = all.current.length ? requestAnimationFrame(draw(now)) : 0;
    };
    return {
      emit: (f) => {
        const el = canvas.current;
        if (!el || calmMotion()) return;
        all.current = addParticles(all.current, f(el.clientWidth, el.clientHeight));
        if (!raf.current) raf.current = requestAnimationFrame(draw(performance.now()));
      },
    };
  }, []);
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    },
    [],
  );
  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />;
}
