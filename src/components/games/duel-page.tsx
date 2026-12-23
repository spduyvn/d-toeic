"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { finishDuel, loadDuel } from "@/db/game-repo";
import { logActivity } from "@/db/repo";
import { getDb } from "@/db/schema";
import type { Word } from "@/lib/content/schema";
import {
  DUEL_MIN_WORDS, DUEL_MS, DUEL_TITLES, DUEL_WORDS, ghostScore, isDuelGame, LOSSES, makeRival, NO_TALLY, POINTS, RANKS, scoreAt, STARS, tally, targetFor,
  type DuelGame, type DuelOutcome, type DuelState, type Mark, type Tally, type Versus,
} from "@/lib/games/duel";
import { pickGameWords } from "@/lib/games/games";
import { formatClock } from "@/lib/reading/timing";
import { FocusHeader, FocusLoading, SessionSummary, useScrollTop } from "../focus";
import { Icon } from "../icon";
import { useSettings } from "../settings-provider";
import { EmptyState } from "../ui";
import { useWordPool } from "../vocab/use-word-pool";
import { MatchPlay, TrueFalsePlay } from "./duel-play";
import { Round } from "./game-page";
import { MissedWords } from "./missed-words";
import { useStopwatch } from "./use-stopwatch";

const EXIT = "/tu-vung/tro-choi/";
const RIVAL_NAME: Record<Versus, string> = { may: "Máy", bong: "Bóng của bạn" };

interface Match {
  versus: Versus;
  rival: Mark[] | null;
  words: Word[];
}
interface End {
  tally: Tally;
  rivalScore: number | null;
  missed: Word[];
  outcome: DuelOutcome;
}

/** /tu-vung/tro-choi/dau/?game= : chọn đối thủ, đấu 60 giây, kết quả. */
export function DuelPage() {
  const raw = useSearchParams()?.get("game");
  const game: DuelGame = isDuelGame(raw) ? raw : "dung-sai";
  return <DuelRunner key={game} game={game} />;
}

function DuelRunner({ game }: { game: DuelGame }) {
  const title = `Đấu: ${DUEL_TITLES[game]}`;
  const pool = useWordPool();
  const { loaded } = useSettings();
  const [ready, setReady] = useState<{ state: DuelState; words: Word[] } | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
  const [end, setEnd] = useState<End | null>(null);
  const [retry, setRetry] = useState<{ words: Word[]; n: number } | null>(null);

  useEffect(() => {
    if (!loaded || !pool.ready || ready) return;
    void (async () => {
      const db = getDb();
      const cards = await db.cards.toArray();
      setReady({ state: await loadDuel(db), words: pickGameWords({ cards, words: pool.words, game: "ghep-cap", size: DUEL_WORDS, now: Date.now(), rng: Math.random }) });
    })();
  }, [loaded, pool.ready, pool.words, ready]);

  const lobby = () => {
    setReady(null); // bốc từ mới và đọc lại hạng
    setMatch(null);
    setEnd(null);
    setRetry(null);
  };

  if (retry) return <Round key={retry.n} game="ghep-cap" words={retry.words} onAgain={lobby} onRetry={(words) => setRetry({ words, n: retry.n + 1 })} />;
  if (!ready) return <FocusLoading title={title} exit={EXIT} />;
  if (ready.words.length < DUEL_MIN_WORDS) {
    return (
      <section>
        <FocusHeader title={title} exit={EXIT} />
        <div className="card">
          <EmptyState icon="vocab" action={<Link href="/tu-vung/hoc/?che-do=moi" className="btn-primary">Học từ mới</Link>}>
            Cần học ít nhất {DUEL_MIN_WORDS} từ để đấu. Bạn có {ready.words.length} từ.
          </EmptyState>
        </div>
      </section>
    );
  }

  const { state, words } = ready;
  if (end && match) {
    const { outcome } = end;
    const right = end.tally.right;
    const total = right + end.tally.wrong;
    const headline = outcome.result === "win" ? "Bạn thắng!" : outcome.result === "lose" ? "Lần này chưa thắng" : outcome.result === "draw" ? "Hòa điểm" : "Đã có bóng để đua";
    const rank = RANKS[outcome.state.rank].name;
    return (
      <section>
        <FocusHeader title={title} exit={EXIT} />
        <SessionSummary
          title={headline}
          right={right}
          total={total}
          extra={end.rivalScore === null ? `${end.tally.score} điểm` : `Bạn ${end.tally.score} điểm, ${match.versus === "may" ? "máy" : "bóng"} ${end.rivalScore} điểm`}
          actions={
            <>
              <Link href={EXIT} className="btn-ghost min-h-12">Xong</Link>
              <button type="button" className="btn-primary min-h-12 flex-1" onClick={lobby}>Đấu tiếp</button>
            </>
          }
        >
          {match.versus === "may" && (
            <div className="space-y-2">
              {outcome.move === "up" && <p className="flex items-center gap-2 font-semibold"><Icon name="trophy" className="size-5 shrink-0 text-amber-600 dark:text-amber-400" /> Lên hạng {rank}!</p>}
              {outcome.move === "down" && <p className="font-semibold">Xuống hạng {rank}. Thắng {STARS} trận là lên lại.</p>}
              <RankLine state={outcome.state} />
            </div>
          )}
          {outcome.newGhost && <p className="flex items-center gap-2 text-sm text-soft"><Icon name="flame" className="size-4 shrink-0" /> Ván tốt nhất từ trước đến nay, bóng của bạn mạnh thêm.</p>}
          <MissedWords
            words={end.missed}
            onRetry={() => setRetry({ words: [...end.missed, ...words.filter((w) => !end.missed.includes(w)).slice(0, Math.max(0, 4 - end.missed.length))].slice(0, 12), n: 0 })}
          />
        </SessionSummary>
      </section>
    );
  }
  if (match) return <Fight title={title} game={game} match={match} onEnd={setEnd} />;

  const start = (versus: Versus) => {
    const rival = versus === "bong" ? (state.ghosts[game] ?? null) : makeRival(targetFor(state, game, Math.random), RANKS[state.rank].accuracy, Math.random);
    setMatch({ versus, rival, words });
  };
  return <Lobby title={title} game={game} state={state} onStart={start} />;
}

function RankLine({ state }: { state: DuelState }) {
  const top = state.rank === RANKS.length - 1;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="font-semibold">Hạng {RANKS[state.rank].name}</span>
      <span className="flex gap-1" role="img" aria-label={`Thắng ${state.stars} trên ${STARS} trận`}>
        {Array.from({ length: STARS }, (_, i) => <span key={i} className={`size-3 rounded-full border ${i < state.stars ? "border-amber-500 bg-amber-500" : "border-edge"}`} />)}
      </span>
      <span className="text-sm text-muted">
        {top ? "Hạng cao nhất" : `Thắng ${STARS - state.stars} trận nữa để lên ${RANKS[state.rank + 1].name}`}
        {state.rank > 0 && state.losses > 0 && `, đã thua liền ${state.losses}/${LOSSES}`}
      </span>
    </div>
  );
}

function Lobby({ title, game, state, onStart }: { title: string; game: DuelGame; state: DuelState; onStart: (v: Versus) => void }) {
  const ghost = state.ghosts[game];
  return (
    <section>
      <FocusHeader title={title} exit={EXIT} />
      <div className="space-y-4">
        <div className="card space-y-4">
          <div>
            <h2 className="text-xl font-bold">Đấu với máy</h2>
            <p className="mt-1 text-sm text-soft">Máy tự chỉnh sức theo các ván gần đây của bạn, hạng càng cao máy càng mạnh.</p>
          </div>
          <RankLine state={state} />
          <button type="button" className="btn-primary min-h-12 w-full" onClick={() => onStart("may")}>
            <Icon name="duel" /> Vào trận
          </button>
        </div>
        <div className="card space-y-4">
          <div>
            <h2 className="text-lg font-bold">Đua với bóng của bạn</h2>
            <p className="mt-1 text-sm text-soft">
              {ghost ? `Bóng chạy lại ván tốt nhất của bạn: ${ghostScore(ghost)} điểm. Không tính vào hạng.` : "Chưa có bóng. Chơi một ván một mình để tạo, lần sau bạn sẽ đua với chính ván đó."}
            </p>
          </div>
          <button type="button" className="btn-ghost min-h-12 w-full" onClick={() => onStart("bong")}>{ghost ? "Đua với bóng" : "Chơi một mình"}</button>
        </div>
        <p className="text-sm text-muted">
          60 giây. Đúng +{POINTS.right}, từ câu đúng thứ {POINTS.streak} liên tiếp thêm {POINTS.bonus}. Sai −{POINTS.wrong}, nên chậm mà chắc vẫn thắng. Kết quả không ảnh hưởng lịch ôn từ.
        </p>
      </div>
    </section>
  );
}

function useVisible(): boolean {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const f = () => setOn(document.visibilityState === "visible");
    f();
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);
  return on;
}

function Fight({ title, game, match, onEnd }: { title: string; game: DuelGame; match: Match; onEnd: (e: End) => void }) {
  const { versus, rival, words } = match;
  const visible = useVisible();
  const [t, setT] = useState<Tally>(NO_TALLY);
  const live = useRef<{ tally: Tally; marks: Mark[]; missed: Word[] }>({ tally: NO_TALLY, marks: [], missed: [] });
  const [over, setOver] = useState(false);
  const saving = useRef(false);
  // Chuyển sang ứng dụng khác thì dừng đồng hồ của cả hai bên
  const clock = useStopwatch(visible && !over, 200);
  useScrollTop();

  const answer = (word: Word, ok: boolean) => {
    const at = clock.read();
    if (at >= DUEL_MS) return;
    const run = live.current;
    run.tally = tally(run.tally, ok);
    run.marks.push({ t: at, score: run.tally.score });
    if (!ok && !run.missed.includes(word)) run.missed.push(word);
    setT(run.tally);
  };

  const timeUp = clock.shown >= DUEL_MS;
  useEffect(() => {
    if (!timeUp || saving.current) return;
    saving.current = true;
    setOver(true);
    void (async () => {
      const run = live.current;
      const db = getDb();
      const outcome = await finishDuel(db, { game, versus, marks: run.marks, rival });
      if (run.marks.length) await logActivity(db, "game", run.marks.length);
      onEnd({ tally: run.tally, rivalScore: rival && ghostScore(rival), missed: run.missed, outcome });
    })();
  }, [timeUp, game, versus, rival, onEnd]);

  const theirs = rival ? scoreAt(rival, clock.shown) : 0;
  const left = Math.ceil(Math.max(0, DUEL_MS - clock.shown) / 1000);
  const scale = Math.max(100, t.score, theirs) * 1.15;
  const Play = game === "dung-sai" ? TrueFalsePlay : MatchPlay;
  return (
    <section>
      <FocusHeader
        title={title}
        exit={EXIT}
        confirm="Thoát bây giờ thì ván này không được tính."
        right={<span role="timer" aria-label={`Còn ${left} giây`} className={`inline-flex shrink-0 items-center gap-1 font-bold tabular-nums ${left <= 10 ? "text-red-700 dark:text-red-300" : ""}`}><Icon name="timer" className="size-4" /> {formatClock(left * 1000)}</span>}
      />
      <div className="mb-4 space-y-2">
        <Lane name="Bạn" score={t.score} scale={scale} tone="bg-brand-600 dark:bg-brand-500" note={t.streak >= POINTS.streak ? `Chuỗi ${t.streak}` : undefined} />
        {rival && <Lane name={RIVAL_NAME[versus]} score={theirs} scale={scale} tone="bg-amber-600 dark:bg-amber-500" />}
      </div>
      {!over && <Play words={words} onAnswer={answer} />}
    </section>
  );
}

function Lane({ name, score, scale, tone, note }: { name: string; score: number; scale: number; tone: string; note?: string }) {
  return (
    <div>
      <div className="flex items-baseline gap-2 text-sm">
        <span className="font-semibold">{name}</span>
        {note && <span className="text-xs text-muted">{note}</span>}
        <span className="ml-auto font-bold tabular-nums">{score}</span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-track" aria-hidden>
        <div className={`h-full origin-left rounded-full transition-transform duration-300 ${tone}`} style={{ transform: `scaleX(${score / scale})` }} />
      </div>
    </div>
  );
}
