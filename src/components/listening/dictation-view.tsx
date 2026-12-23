"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { DictationItem } from "@/lib/listening/data";
import { gradeDictation, type DictationResult } from "@/lib/listening/dictation";
import { useTranslations } from "../english/english-text";
import { ActionBar, KeyHint, useScrollTop } from "../focus";
import { useAutoPlay } from "./questions";
import { ClipLine, PlayerBar } from "./player-ui";
import type { Player } from "./use-player";

/**
 * Chép chính tả một câu: nghe, gõ lại, Enter để chấm (Shift+Enter nghe lại). Chấm xong hiện từng từ
 * đúng, gõ nhầm nhẹ, thiếu, thừa; Enter lần nữa để sang câu tiếp.
 */
export function DictationView({ item, label, player, onDone }: { item: DictationItem; label: string; player: Player; onDone: (r: DictationResult, ms: number) => void }) {
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<DictationResult | null>(null);
  const started = useRef(Date.now());
  const elapsed = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const vi = useTranslations();
  const play = useMemo(() => () => void player.play([item.clip]), [player, item.clip]);

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);
  useScrollTop();
  useAutoPlay(play);

  const check = () => {
    if (result) return;
    elapsed.current = Date.now() - started.current;
    setResult(gradeDictation(item.clip.text, typed));
    setTimeout(() => {
      nextRef.current?.focus({ preventScroll: true });
      resultRef.current?.scrollIntoView({ block: "nearest" });
    }, 0);
  };

  return (
    <div className="space-y-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <h2 className="text-xl font-semibold">Nghe và gõ lại câu tiếng Anh.</h2>
      <PlayerBar player={player} onPlay={play} label="Nghe câu" keyboard={false} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
        className="space-y-2"
      >
        <label htmlFor="chep" className="text-sm text-soft">
          Câu bạn nghe được <span className="text-xs text-muted">({item.words} từ · Enter để chấm, Shift+Enter nghe lại)</span>
        </label>
        <input
          id="chep"
          ref={inputRef}
          lang="en"
          className="field w-full"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={typed}
          readOnly={!!result}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.shiftKey) {
              e.preventDefault();
              play();
            }
          }}
        />
        {!result && (
          <button type="submit" className="btn-primary min-h-12 w-full">
            Chấm
          </button>
        )}
      </form>

      {result && (
        <div ref={resultRef} role="status" className={`space-y-2 rounded-xl px-4 py-3 ${result.correct ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100"}`}>
          <p className="font-semibold">{result.correct ? "Chính xác!" : `Đúng ${Math.round(result.score * 100)}% số từ.`}</p>
          <p className="flex flex-wrap gap-x-1.5 gap-y-1 text-lg" lang="en">
            {result.marks.map((m, i) => (
              <span
                key={i}
                className={
                  m.status === "ok"
                    ? "text-emerald-800 dark:text-emerald-300"
                    : m.status === "typo"
                      ? "rounded bg-amber-200 px-1 text-amber-950"
                      : "rounded bg-red-200 px-1 font-semibold text-red-950 underline decoration-dotted"
                }
                title={m.status === "typo" ? `Bạn gõ "${m.typed}"` : m.status === "missing" ? "Thiếu hoặc sai" : undefined}
              >
                {m.word}
                {m.status === "typo" && <span className="sr-only"> (bạn gõ {m.typed})</span>}
                {m.status === "missing" && <span className="sr-only"> (thiếu)</span>}
              </span>
            ))}
          </p>
          {result.extra.length > 0 && <p>Từ thừa: <span lang="en" className="line-through">{result.extra.join(" ")}</span></p>}
          <p className="text-xs opacity-80">Xanh: đúng. Nền vàng: gõ nhầm một chữ (vẫn tính đúng). Nền đỏ: thiếu hoặc sai từ.</p>
          <ClipLine clip={item.clip} player={player} prefix="Câu đúng:" vi={vi(item.clip.text)} />
        </div>
      )}
      {result && (
        <ActionBar>
          <button ref={nextRef} type="button" className="btn-primary min-h-12 w-full" onClick={() => onDone(result, elapsed.current)}>
            Tiếp <KeyHint>Enter</KeyHint>
          </button>
        </ActionBar>
      )}
    </div>
  );
}
