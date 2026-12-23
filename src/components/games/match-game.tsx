"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSpeech } from "@/hooks/use-speech";
import { matchDone, pickTile, splitBoards, startMatch, type MatchState, type Side } from "@/lib/games/match";
import { ActionBar, KeyHint, useScrollTop } from "../focus";
import { useSettings } from "../settings-provider";
import { AirportScene } from "./arcade/airport-scene";
import type { GameProps } from "./game-page";
import { MatchBoard } from "./match-board";

/** Ghép cặp: mỗi bảng tối đa 6 từ. */
export function MatchGame({ words, listen, onProgress, onRunning, onFinish }: GameProps & { listen: boolean }) {
  const { settings } = useSettings();
  const { say } = useSpeech();
  const [boards] = useState(() => splitBoards(words));
  const byId = useMemo(() => new Map(words.map((w) => [w.id, w])), [words]);
  const [at, setAt] = useState(0);
  const [s, setS] = useState<MatchState>(() => startMatch(boards[0], Math.random));
  const missed = useRef<string[]>([]);
  const [misses, setMisses] = useState(0);
  const nextRef = useRef<HTMLButtonElement>(null);
  const finished = useRef(false);
  const complete = matchDone(s);
  const total = boards.reduce((n, b) => n + b.length, 0);
  const before = boards.slice(0, at).reduce((n, b) => n + b.length, 0);

  useScrollTop(at);
  useEffect(() => onProgress(before + s.matched.length, total), [before, s.matched.length, total, onProgress]);
  useEffect(() => {
    onRunning(!complete);
    if (complete) nextRef.current?.focus({ preventScroll: true });
  }, [complete, onRunning]);

  const pick = (side: Side, id: string) => {
    if (s.matched.includes(id)) return;
    const next = pickTile(s, side, id);
    setS(next);
    if (next.bad) setMisses(misses + 1);
    // Bản nghe: chọn ô là nghe. Bản thường: ghép đúng thì đọc từ lên để nhớ luôn âm.
    if (listen ? side === "word" : settings.autoSpeak && next.matched.length > s.matched.length) say(byId.get(id)!.word);
  };

  const goOn = () => {
    if (finished.current) return;
    missed.current.push(...s.missed);
    if (at + 1 < boards.length) {
      setAt(at + 1);
      setS(startMatch(boards[at + 1], Math.random));
      return;
    }
    finished.current = true;
    const wrong = new Set(missed.current);
    const played = boards.flat();
    onFinish({ right: played.length - wrong.size, total: played.length, missed: played.filter((w) => wrong.has(w.id)) });
  };

  return (
    <div className="space-y-3">
      <h2 className="font-semibold">
        {listen ? "Chạm để nghe từ, rồi chọn nghĩa đúng." : "Chọn một từ và nghĩa của nó."}
        {boards.length > 1 && <span className="font-normal text-muted"> Bảng {at + 1}/{boards.length}</span>}
      </h2>
      <AirportScene racer={settings.racer} sent={before + s.matched.length} total={total} bag={byId.get(s.matched.at(-1) ?? "") ?? null} misses={misses} complete={complete} last={at + 1 === boards.length} />
      <MatchBoard s={s} byId={byId} boardKey={at} listen={listen} luggage onPick={pick} />
      <p role="status" className="min-h-6 text-sm text-soft">
        {complete ? `Xong bảng này${s.missed.length ? `, ghép nhầm ${s.missed.length} từ` : ", không nhầm từ nào"}.` : s.bad ? "Chưa đúng, thử lại nhé." : ""}
      </p>
      {complete && (
        <ActionBar>
          <button ref={nextRef} type="button" className="btn-primary min-h-12 w-full" onClick={goOn}>
            {at + 1 < boards.length ? "Bảng tiếp theo" : "Xem kết quả"} <KeyHint>Enter</KeyHint>
          </button>
        </ActionBar>
      )}
    </div>
  );
}
