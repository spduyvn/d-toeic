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
import { playGameSound, type GameSound } from "@/lib/games/game-sound";
import { RACERS, rivalRacer, type RacerId } from "@/lib/games/racers";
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
import { RaceFinish, RaceScene, type RaceEnd, type RaceEvent } from "./race/race-scene";
import { RaceSetup } from "./race/race-setup";
import { useStopwatch, useVisible } from "./use-stopwatch";

const EXIT = "/tu-vung/tro-choi/";
const RIVAL_NAME: Record<Versus, string> = { may: "Máy", bong: "Bóng của bạn" };

interface Match {
  versus: Versus;
  rival: Mark[] | null;
  words: Word[];
  /** Tay đua của đối thủ (bóng thì đi cùng xe với người chơi). */
  rivalRacer: RacerId;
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
  const { loaded, settings } = useSettings();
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
        {game === "dung-sai" && <RaceFinish map={settings.raceMap} mine={settings.racer} rival={match.rival && match.rivalRacer} rivalName={rivalLabel(match)} end={endOf(outcome.result)} />}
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
    setMatch({ versus, rival, words, rivalRacer: versus === "bong" ? settings.racer : rivalRacer(settings.racer, Math.random) });
  };
  return <Lobby title={title} game={game} state={state} onStart={start} />;
}

const rivalLabel = (m: Match) => (m.versus === "bong" ? "Bóng" : RACERS[m.rivalRacer].name);
const endOf = (r: DuelOutcome["result"]): RaceEnd => (r === "lose" ? "rival" : r === "draw" ? "draw" : "me");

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
  const { settings, update } = useSettings();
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
        {game === "dung-sai" && <div className="card"><RaceSetup /></div>}
        <div className="card space-y-4">
          <div>
            <h2 className="text-lg font-bold">Đua với bóng của bạn</h2>
            <p className="mt-1 text-sm text-soft">
              {ghost ? `Bóng chạy lại ván tốt nhất của bạn: ${ghostScore(ghost)} điểm. Không tính vào hạng.` : "Chưa có bóng. Chơi một ván một mình để tạo, lần sau bạn sẽ đua với chính ván đó."}
            </p>
          </div>
          <button type="button" className="btn-ghost min-h-12 w-full" onClick={() => onStart("bong")}>{ghost ? "Đua với bóng" : "Chơi một mình"}</button>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
          <input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={settings.gameSound} onChange={(e) => void update({ gameSound: e.target.checked })} />
          Âm thanh và rung
        </label>
        <p className="text-sm text-muted">
          60 giây. Đúng +{POINTS.right}, từ câu đúng thứ {POINTS.streak} liên tiếp thêm {POINTS.bonus}. Sai −{POINTS.wrong}, nên chậm mà chắc vẫn thắng. Kết quả không ảnh hưởng lịch ôn từ.
        </p>
      </div>
    </section>
  );
}

function Fight({ title, game, match, onEnd }: { title: string; game: DuelGame; match: Match; onEnd: (e: End) => void }) {
  const { versus, rival, words } = match;
  const visible = useVisible();
  const [t, setT] = useState<Tally>(NO_TALLY);
  const live = useRef<{ tally: Tally; marks: Mark[]; missed: Word[] }>({ tally: NO_TALLY, marks: [], missed: [] });
  const [over, setOver] = useState<RaceEnd | null>(null);
  const { settings } = useSettings();
  const [count, setCount] = useState(3);
  const [event, setEvent] = useState<RaceEvent | null>(null);
  const sound = settings.gameSound;
  const play = (s: GameSound) => {
    if (sound) playGameSound(s);
  };
  const saving = useRef(false);
  // Chuyển sang ứng dụng khác thì dừng đồng hồ của cả hai bên
  const clock = useStopwatch(visible && !over && count === 0, 200);
  useScrollTop();

  useEffect(() => {
    if (sound) playGameSound(count ? "tick" : "go");
    if (!count) return;
    const t = setTimeout(() => setCount(count - 1), 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  const answer = (word: Word, ok: boolean) => {
    const at = clock.read();
    if (at >= DUEL_MS) return;
    const run = live.current;
    const before = run.tally.score;
    run.tally = tally(run.tally, ok);
    run.marks.push({ t: at, score: run.tally.score });
    if (!ok && !run.missed.includes(word)) run.missed.push(word);
    setT(run.tally);
    const nitro = ok && run.tally.streak >= POINTS.streak;
    setEvent({ n: run.marks.length, ok, nitro, delta: run.tally.score - before, streak: run.tally.streak });
    play(ok ? (nitro ? "nitro" : "right") : "wrong");
  };

  const timeUp = clock.shown >= DUEL_MS;
  useEffect(() => {
    if (!timeUp || saving.current) return;
    saving.current = true;
    void (async () => {
      const run = live.current;
      const theirs = rival ? ghostScore(rival) : -1;
      setOver(run.tally.score > theirs ? "me" : run.tally.score < theirs ? "rival" : "draw");
      const db = getDb();
      const outcome = await finishDuel(db, { game, versus, marks: run.marks, rival });
      if (run.marks.length) await logActivity(db, "game", run.marks.length);
      if (sound) playGameSound(run.tally.score < theirs ? "lose" : "win");
      // Xem xe về đích một nhịp rồi mới sang kết quả
      if (game === "dung-sai") await new Promise((r) => setTimeout(r, 2600));
      onEnd({ tally: run.tally, rivalScore: rival && ghostScore(rival), missed: run.missed, outcome });
    })();
  }, [timeUp, game, versus, rival, onEnd, sound]);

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
      {game === "dung-sai" ? (
        <div className="mb-4">
          <RaceScene
            map={settings.raceMap}
            me={{ racer: settings.racer, score: t.score }}
            rival={rival && { racer: match.rivalRacer, score: theirs, name: rivalLabel(match), ghost: versus === "bong" }}
            running={visible && !over && count === 0}
            left={left}
            event={event}
            end={over}
            count={count}
          />
        </div>
      ) : (
      <div className="mb-4 space-y-2">
        <Lane name="Bạn" score={t.score} scale={scale} tone="bg-brand-600 dark:bg-brand-500" note={t.streak >= POINTS.streak ? `Chuỗi ${t.streak}` : undefined} />
        {rival && <Lane name={RIVAL_NAME[versus]} score={theirs} scale={scale} tone="bg-amber-600 dark:bg-amber-500" />}
      </div>
      )}
      {count > 0 && <p role="status" className="py-6 text-center text-4xl font-black">{game === "dung-sai" ? "Sẵn sàng!" : count}</p>}
      {!over && count === 0 && <Play words={words} onAnswer={answer} />}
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
