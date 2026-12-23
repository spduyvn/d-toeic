"use client";

import { useEffect, type ReactNode } from "react";
import { useSpeech } from "@/hooks/use-speech";
import { stopSpeaking } from "@/lib/speech";
import { passageLines } from "@/lib/translate/segments";
import { Icon } from "../icon";
import { TapText, ViButton, ViText } from "./english-text";

/**
 * Bài đọc Part 6, 7 giữ nguyên cách trình bày, chia sẵn từng câu: chạm vào từ thì bảng tra có cả bản dịch của câu đó.
 * `showVi`: đã bấm "Dịch cả bài", mỗi dòng có bản dịch bên dưới. `slot` vẽ chỗ đánh dấu [n], `open(n)` cho biết
 * chỗ trống đã trả lời chưa, `fill(n)` là chữ điền vào khi đọc to và khi dịch chỗ trống là cả một câu.
 */
export function PassageText({ text, part, vi, showVi, slot, open, fill }: { text: string; part: 6 | 7; vi: (text: string) => string | undefined; showVi: boolean; slot: (n: number) => ReactNode; open?: (n: number) => boolean; fill?: (n: number) => string | undefined }) {
  return (
    <div className="leading-relaxed">
      {passageLines(text, part).map((line, i) => {
        if (!line.length) return <div key={i} className="h-3" />;
        const meanings = line.map((s) => {
          if (s.kind === "text") return vi(s.text);
          const answer = fill?.(s.n!);
          return answer ? vi(answer) : s.text;
        });
        const translated = line.some((s, k) => (s.kind === "text" || fill?.(s.n!)) && meanings[k]);
        return (
          <div key={i}>
            <p>
              {line.map((s, k) => (
                <span key={k}>
                  {k > 0 && " "}
                  {s.kind === "mark" ? slot(s.n!) : <TapText text={s.text} vi={meanings[k] && <ViText vi={meanings[k]} open={open} />} speech={s.text.replace(/\[(\d)\]/g, (_, n: string) => fill?.(Number(n)) ?? "blank")} slot={slot} />}
                </span>
              ))}
            </p>
            {showVi && translated && (
              <p className="mb-1.5 border-l-2 border-current pl-2 text-sm italic text-soft">
                {line.map((s, k) => <span key={k}>{k > 0 && " "}<ViText vi={meanings[k] ?? s.text} open={open} /></span>)}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Hàng nút của bài đọc: nghe cả bài (bấm lần nữa để dừng) và dịch cả bài. */
export function PassageTools({ speech, showVi, onToggle }: { speech: string; showVi: boolean; /** Không có khi người học đã tắt bản dịch. */ onToggle?: () => void }) {
  const { available, say } = useSpeech();
  useEffect(() => stopSpeaking, []);
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2">
      {available && (
        <button type="button" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-soft hover:bg-track" onClick={() => (window.speechSynthesis.speaking ? stopSpeaking() : say(speech))}>
          <Icon name="volume" className="size-4" /> Nghe cả bài / dừng
        </button>
      )}
      {onToggle && <ViButton shown={showVi} onClick={onToggle} label="Dịch cả bài" />}
      <span className="text-xs text-muted">Chạm vào từ để tra và xem dịch câu đó.</span>
    </div>
  );
}
