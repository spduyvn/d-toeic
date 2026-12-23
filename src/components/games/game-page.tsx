"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { saveRecord } from "@/db/game-repo";
import { logActivity } from "@/db/repo";
import { getDb } from "@/db/schema";
import type { Word } from "@/lib/content/schema";
import { GAMES, isGame, pickGameWords, type GameId } from "@/lib/games/games";
import { formatClock } from "@/lib/reading/timing";
import { FocusHeader, FocusLoading, SessionSummary } from "../focus";
import { Icon } from "../icon";
import { useSettings } from "../settings-provider";
import { EmptyState } from "../ui";
import { SpeakButton } from "../vocab/speak-button";
import { useWordPool } from "../vocab/use-word-pool";
import { MatchGame } from "./match-game";
import { SpellGame } from "./spell-game";
import { useStopwatch } from "./use-stopwatch";

const EXIT = "/tu-vung/tro-choi/";

export interface GameResult {
  right: number;
  total: number;
  missed: Word[];
}
export interface GameProps {
  words: Word[];
  onProgress: (value: number, max: number) => void;
  /** Đang chơi (đồng hồ chạy) hay đang đọc kết quả. */
  onRunning: (on: boolean) => void;
  onFinish: (r: GameResult) => void;
}

/** /tu-vung/tro-choi/choi/?game= : chọn từ, chạy một ván, tổng kết. */
export function GamePage() {
  const raw = useSearchParams()?.get("game");
  const game: GameId = isGame(raw) ? raw : "ghep-cap";
  return <GameRunner key={game} game={game} />;
}

function GameRunner({ game }: { game: GameId }) {
  const info = GAMES[game];
  const pool = useWordPool();
  const { loaded } = useSettings();
  const [round, setRound] = useState(0);
  const [words, setWords] = useState<Word[] | null>(null);

  useEffect(() => {
    if (!loaded || !pool.ready || words) return;
    void (async () => {
      const cards = await getDb().cards.toArray();
      setWords(pickGameWords({ cards, words: pool.words, game, now: Date.now(), rng: Math.random }));
    })();
  }, [loaded, pool.ready, pool.words, words, game]);

  if (!words) return <FocusLoading title={info.title} exit={EXIT} />;
  if (words.length < info.min) {
    return (
      <section>
        <FocusHeader title={info.title} exit={EXIT} />
        <div className="card">
          <EmptyState icon="vocab" action={<Link href="/tu-vung/hoc/?che-do=moi" className="btn-primary">Học từ mới</Link>}>
            Trò chơi chỉ dùng từ bạn đã học. Học thêm vài từ rồi quay lại nhé.
          </EmptyState>
        </div>
      </section>
    );
  }
  const start = (next: Word[] | null) => {
    setWords(next);
    setRound((n) => n + 1);
  };
  return <Round key={round} game={game} words={words} onAgain={() => start(null)} onRetry={start} />;
}

function Round({ game, words, onAgain, onRetry }: { game: GameId; words: Word[]; onAgain: () => void; onRetry: (words: Word[]) => void }) {
  const info = GAMES[game];
  const { settings } = useSettings();
  const [progress, setProgress] = useState({ value: 0, max: words.length });
  const [running, setRunning] = useState(false);
  const [end, setEnd] = useState<(GameResult & { ms?: number; record: boolean }) | null>(null);
  const clock = useStopwatch(running && !end);
  const timed = settings.gameTimer;

  const onProgress = useCallback((value: number, max: number) => setProgress((p) => (p.value === value && p.max === max ? p : { value, max })), []);

  const finish = async (r: GameResult) => {
    const ms = timed ? clock.read() : undefined;
    const db = getDb();
    await logActivity(db, "game", r.total);
    // Ván thiếu từ hoặc luyện lại từ sai thì ngắn hơn, không so với kỷ lục
    const record = words.length === info.size && (await saveRecord(db, game, { right: r.right, total: r.total, ms, at: Date.now() }));
    setEnd({ ...r, ms, record });
  };

  if (end) {
    // Ghép cặp cần ít nhất 4 từ mới có cái để chọn: thiếu thì thêm từ đã đúng trong ván
    const extra = words.filter((w) => !end.missed.includes(w)).slice(0, Math.max(0, info.min - end.missed.length));
    return (
      <section>
        <FocusHeader title={info.title} exit={EXIT} value={progress.max} max={progress.max} progressLabel="Tiến độ ván" />
        <SessionSummary
          right={end.right}
          total={end.total}
          unit="từ"
          extra={end.ms === undefined ? undefined : `Thời gian ${formatClock(end.ms)}`}
          actions={
            <>
              <Link href={EXIT} className="btn-ghost min-h-12">Xong</Link>
              <button type="button" className="btn-primary min-h-12 flex-1" onClick={onAgain}>Ván mới</button>
            </>
          }
        >
          {end.record && (
            <p className="flex items-center gap-2 font-semibold"><Icon name="trophy" className="size-5 shrink-0 text-amber-600 dark:text-amber-400" /> Kỷ lục mới của bạn!</p>
          )}
          {end.missed.length > 0 && (
            <div>
              <h3 className="font-semibold">Từ cần để ý</h3>
              <ul className="mt-2 divide-y divide-line">
                {end.missed.map((w) => (
                  <li key={w.id} className="flex items-center gap-3 py-2">
                    <span className="min-w-0 flex-1"><span className="font-semibold" lang="en">{w.word}</span> <span className="text-soft">{w.vi}</span></span>
                    <SpeakButton text={w.word} />
                  </li>
                ))}
              </ul>
              <button type="button" className="btn-ghost mt-3 w-full" onClick={() => onRetry([...end.missed, ...extra])}>
                <Icon name="repeat" /> Luyện lại từ sai
              </button>
            </div>
          )}
        </SessionSummary>
      </section>
    );
  }

  const props: GameProps = { words, onProgress, onRunning: setRunning, onFinish: (r) => void finish(r) };
  return (
    <section>
      <FocusHeader
        title={info.title}
        exit={EXIT}
        value={progress.value}
        max={progress.max}
        progressLabel="Tiến độ ván"
        right={timed ? <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold tabular-nums" role="timer" aria-label={`Đã chơi ${formatClock(clock.shown)}`}><Icon name="timer" className="size-4" /> {formatClock(clock.shown)}</span> : undefined}
      />
      {game === "xep-chu" ? <SpellGame {...props} /> : <MatchGame {...props} listen={game === "ghep-nghe"} />}
    </section>
  );
}
