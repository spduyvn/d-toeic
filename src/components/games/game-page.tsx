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
import { useWordPool } from "../vocab/use-word-pool";
import { ArcadeFinish } from "./arcade/arcade-finish";
import { FallingGame } from "./falling-game";
import { MatchGame } from "./match-game";
import { MissedWords } from "./missed-words";
import { SpellGame } from "./spell-game";
import { SurvivalGame } from "./survival-game";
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
  // Luyện lại từ sai của game nhiều mạng thì chuyển sang Ghép cặp: vài từ không đủ để chơi tiếp game cũ
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (!loaded || !pool.ready || words) return;
    void (async () => {
      const cards = await getDb().cards.toArray();
      setWords(pickGameWords({ cards, words: pool.words, game, now: Date.now(), rng: Math.random }));
    })();
  }, [loaded, pool.ready, pool.words, words, game]);

  if (!words) return <FocusLoading title={info.title} exit={EXIT} />;
  if (!retrying && words.length < info.min) {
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
    setRetrying(next !== null);
    setRound((n) => n + 1);
  };
  return <Round key={round} game={retrying && info.endless ? "ghep-cap" : game} words={words} onAgain={() => start(null)} onRetry={start} />;
}

/** Một ván từ đầu đến tổng kết. */
export function Round({ game, words, onAgain, onRetry }: { game: GameId; words: Word[]; onAgain: () => void; onRetry: (words: Word[]) => void }) {
  const info = GAMES[game];
  const { settings } = useSettings();
  const [progress, setProgress] = useState({ value: 0, max: words.length });
  const [running, setRunning] = useState(false);
  const [end, setEnd] = useState<(GameResult & { ms?: number; record: boolean }) | null>(null);
  const clock = useStopwatch(running && !end);
  const timed = settings.gameTimer && !info.endless;

  const onProgress = useCallback((value: number, max: number) => setProgress((p) => (p.value === value && p.max === max ? p : { value, max })), []);

  const finish = async (r: GameResult) => {
    const ms = timed ? clock.read() : undefined;
    const db = getDb();
    await logActivity(db, "game", r.total);
    // Ván thiếu từ hoặc luyện lại từ sai thì ngắn hơn, không so với kỷ lục
    const record = (info.endless || words.length === info.size) && (await saveRecord(db, game, { right: r.right, total: r.total, ms, at: Date.now() }));
    setEnd({ ...r, ms, record });
  };

  if (end) {
    // Ghép cặp cần ít nhất 4 từ mới có cái để chọn: thiếu thì thêm từ đã đúng trong ván
    const extra = words.filter((w) => !end.missed.includes(w)).slice(0, Math.max(0, (info.endless ? GAMES["ghep-cap"].min : info.min) - end.missed.length));
    return (
      <section>
        <FocusHeader title={info.title} exit={EXIT} value={info.endless ? undefined : progress.max} max={progress.max} progressLabel="Tiến độ ván" />
        <ArcadeFinish game={game} racer={settings.racer} happy={!info.endless || end.record} party={end.record || (!info.endless && end.missed.length === 0)} />
        <SessionSummary
          title={info.endless ? `Bạn vượt qua ${end.right} từ` : undefined}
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
          <MissedWords words={end.missed} onRetry={() => onRetry([...end.missed, ...extra].slice(0, GAMES["ghep-cap"].size))} />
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
        confirm={info.endless ? "Thoát bây giờ thì ván này không được tính." : undefined}
        value={info.endless ? undefined : progress.value}
        max={progress.max}
        progressLabel="Tiến độ ván"
        right={timed ? <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold tabular-nums" role="timer" aria-label={`Đã chơi ${formatClock(clock.shown)}`}><Icon name="timer" className="size-4" /> {formatClock(clock.shown)}</span> : undefined}
      />
      {game === "xep-chu" ? <SpellGame {...props} /> : game === "sinh-ton" ? <SurvivalGame {...props} /> : game === "chu-roi" ? <FallingGame {...props} /> : <MatchGame {...props} listen={game === "ghep-nghe"} />}
    </section>
  );
}
