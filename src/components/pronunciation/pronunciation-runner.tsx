"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { recordPracticeAnswer } from "@/db/practice-repo";
import { getDb } from "@/db/schema";
import { useRecognizer } from "@/hooks/use-recognizer";
import { useSpeech } from "@/hooks/use-speech";
import { allPairs, buildPairQuiz, buildStressQuiz, judgePair, practiceSentences, scoreSentence, type PairJudgement, type PairQuestion, type SentenceScore, type StressQuestion } from "@/lib/pronunciation/drills";
import { PAIR_GROUPS, PAIR_VOICES, pairClip } from "@/lib/pronunciation/pairs";
import { shuffle } from "@/lib/random";
import { WORDS } from "@/lib/vocab/data";
import { ChoiceView } from "../choice-view";
import { ActionBar, FocusHeader, SessionSummary } from "../focus";
import { usePlayer } from "../listening/use-player";
import { PlayerBar } from "../listening/player-ui";
import { useSettings } from "../settings-provider";
import { Ipa } from "../vocab/word-card";
import { Icon } from "../icon";

type Mode = "nghe" | "doc" | "trong-am" | "cau";
const TITLES: Record<Mode, string> = { nghe: "Nghe phân biệt cặp âm", doc: "Đọc cặp âm", "trong-am": "Trọng âm", cau: "Đọc to câu ví dụ" };
const LENGTH: Record<Mode, number> = { nghe: 10, doc: 8, "trong-am": 10, cau: 5 };

const save = (itemId: string, correct: boolean, ms?: number) => void recordPracticeAnswer(getDb(), { source: "pronunciation", itemId, correct, ms });

export function PronunciationRunner() {
  const params = useSearchParams();
  const raw = params?.get("loai") ?? "nghe";
  const mode: Mode = raw in TITLES ? (raw as Mode) : "nghe";
  const group = params?.get("nhom") ?? "all";
  const [round, setRound] = useState(0);
  const [score, setScore] = useState<{ right: number; total: number } | null>(null);
  const groupName = PAIR_GROUPS.find((g) => g.id === group)?.contrast;

  const [pos, setPos] = useState({ i: 0, n: LENGTH[mode] });
  const onPos = useCallback((i: number, n: number) => setPos({ i, n }), []);

  const done = (right: number, total: number) => setScore({ right, total });
  const again = () => {
    setScore(null);
    setPos((p) => ({ ...p, i: 0 }));
    setRound((r) => r + 1);
  };

  return (
    <section>
      <FocusHeader title={`${TITLES[mode]}${groupName && (mode === "nghe" || mode === "doc") ? `: ${groupName}` : ""}`} exit="/phat-am/" value={score ? pos.n : pos.i} max={pos.n} progressLabel="Tiến độ lượt luyện" />
      {score ? (
        <SessionSummary
          right={score.right}
          total={score.total}
          unit={mode === "cau" ? "câu đọc tốt" : "câu"}
          actions={
            <>
              <Link href="/phat-am/" className="btn-ghost min-h-12">Xong</Link>
              <button type="button" className="btn-primary min-h-12 flex-1" onClick={again}>Lượt khác</button>
            </>
          }
        />
      ) : mode === "nghe" ? (
        <PairListen key={round} group={group} onPos={onPos} onDone={done} />
      ) : mode === "doc" ? (
        <PairSpeak key={round} group={group} onPos={onPos} onDone={done} />
      ) : mode === "trong-am" ? (
        <StressQuiz key={round} onPos={onPos} onDone={done} />
      ) : (
        <ReadAloud key={round} onPos={onPos} onDone={done} />
      )}
    </section>
  );
}

type Done = (right: number, total: number) => void;

/** Tạo đề ngẫu nhiên chỉ ở trình duyệt (sau khi gắn), tránh lệch nội dung với bản dựng sẵn ở máy chủ. */
function useClientValue<T>(make: () => T): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setValue(make()), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return value;
}

type OnPos = (i: number, n: number) => void;

/** Báo vị trí hiện tại lên thanh trên. */
function usePos(onPos: OnPos, i: number, n: number | undefined) {
  useEffect(() => {
    if (n) onPos(i, n);
  }, [onPos, i, n]);
}

function PairListen({ group, onPos, onDone }: { group: string; onPos: OnPos; onDone: Done }) {
  const qs = useClientValue<PairQuestion[]>(() => buildPairQuiz(group, LENGTH.nghe));
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const player = usePlayer();
  usePos(onPos, i, qs?.length);
  const q = qs?.[i];
  const g = PAIR_GROUPS.find((x) => x.id === q?.groupId);
  const play = () => q && void player.play([pairClip(q.heard, q.voice)]);

  // Tự phát khi sang câu mới (setTimeout để StrictMode chạy hiệu ứng hai lần không phát hai lần)
  useEffect(() => {
    const t = setTimeout(play, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, qs]);

  if (!qs || !q) return null;
  return (
    <div>
      <ChoiceView
        key={q.id + i}
        label={g?.contrast ?? "Cặp âm"}
        prompt="Bạn nghe thấy từ nào?"
        optionsLang="en"
        options={q.options.map((w) => `${w.word}  ${w.ipa}`)}
        correctIndex={q.correctIndex}
        explanation={
          <div className="space-y-2">
            <p lang="en">{q.options.map((w) => `${w.word} ${w.ipa} (${w.vi})`).join(" · ")}</p>
            {g && <p>{g.tip}</p>}
            <div className="flex flex-wrap gap-2">
              {q.options.map((w) => (
                <button key={w.word} type="button" className="btn-ghost" onClick={() => void player.play([pairClip(w, q.voice)])}>
                  <Icon name="volume" /> {w.word}
                </button>
              ))}
            </div>
          </div>
        }
        onDone={(correct, ms) => {
          save(q.id, correct, ms);
          const r = right + (correct ? 1 : 0);
          setRight(r);
          if (i + 1 >= qs.length) onDone(r, qs.length);
          else setI(i + 1);
        }}
      >
        <PlayerBar player={player} onPlay={play} label="Nghe lại" />
      </ChoiceView>
    </div>
  );
}

const VERDICT: Record<PairJudgement, { text: string; cls: string }> = {
  good: { text: "Tốt! Máy nghe đúng từ bạn đọc.", cls: "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" },
  close: { text: "Gần đúng. Đọc rõ âm cuối và thử lại.", cls: "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100" },
  confused: { text: "Máy nghe thành từ còn lại của cặp: hai âm chưa tách bạch.", cls: "bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100" },
  retry: { text: "Chưa nhận ra. Nghe mẫu rồi thử lại.", cls: "bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100" },
};

function MicMissing() {
  return (
    <div className="card space-y-2" role="alert">
      <p className="font-semibold">Trình duyệt này chưa hỗ trợ nhận dạng giọng nói.</p>
      <p className="text-sm">Hãy mở app bằng Chrome, Edge hoặc Safari (có mạng) để dùng phần chấm giọng. Phần nghe phân biệt cặp âm và trọng âm vẫn dùng được ở mọi trình duyệt.</p>
      <Link href="/phat-am/luyen/?loai=nghe" className="btn-primary">Luyện nghe cặp âm</Link>
    </div>
  );
}

function PairSpeak({ group, onPos, onDone }: { group: string; onPos: OnPos; onDone: Done }) {
  const rec = useRecognizer();
  const player = usePlayer();
  const items = useClientValue(() =>
    shuffle(allPairs(group))
      .slice(0, LENGTH.doc)
      .map(({ group: g, pair, index }) => {
        const k = Math.random() < 0.5 ? 0 : 1;
        return { id: `say:${g.id}:${index}:${pair[k].word}`, group: g, target: pair[k], other: pair[1 - k] };
      }),
  );
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const [result, setResult] = useState<{ verdict: PairJudgement; heard: string } | null>(null);
  usePos(onPos, i, items?.length);
  const it = items?.[i];
  if (rec.supported === false) return <MicMissing />;
  if (!rec.supported || !items || !it) return null;

  const speak = async () => {
    const heard = await rec.listen();
    if (!heard.length) return;
    const r = judgePair(it.target.word, it.other.word, heard);
    setResult(r);
  };
  const next = () => {
    const ok = result?.verdict === "good";
    // Bỏ qua khi chưa đọc thì không ghi vào nhật ký
    if (result) save(it.id, ok);
    const r = right + (ok ? 1 : 0);
    setRight(r);
    setResult(null);
    if (i + 1 >= items.length) onDone(r, items.length);
    else setI(i + 1);
  };

  return (
    <div className="card space-y-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{it.group.contrast}</p>
      <div>
        <p className="text-3xl font-bold" lang="en">{it.target.word}</p>
        <p className="mt-1 text-sm"><Ipa ipa={it.target.ipa} /> · {it.target.vi}</p>
        <p className="mt-1 text-sm text-muted">Đừng đọc thành <span lang="en">{it.other.word}</span> {it.other.ipa}</p>
      </div>
      <p className="text-sm">{it.group.tip}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" onClick={() => void player.play([pairClip(it.target, PAIR_VOICES[0])])}><Icon name="volume" /> Nghe mẫu</button>
        <button type="button" className="btn-primary" onClick={() => (rec.listening ? rec.stop() : void speak())} aria-live="polite">
          <Icon name={rec.listening ? "stop" : "mic"} /> {rec.listening ? "Đang nghe… bấm để dừng" : result ? "Đọc lại" : "Bấm rồi đọc"}
        </button>
      </div>
      {rec.error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{rec.error}</p>}
      {result && (
        <div role="status" className={`rounded-xl px-4 py-3 text-sm ${VERDICT[result.verdict].cls}`}>
          <p className="font-semibold">{VERDICT[result.verdict].text}</p>
          <p className="mt-1">Máy nghe được: <span lang="en">&quot;{result.heard || "…"}&quot;</span></p>
        </div>
      )}
      <ActionBar>
        <button type="button" className={`${result ? "btn-primary" : "btn-ghost"} min-h-12 w-full`} onClick={next}>{result ? "Tiếp" : "Bỏ qua"}</button>
      </ActionBar>
    </div>
  );
}

function StressQuiz({ onPos, onDone }: { onPos: OnPos; onDone: Done }) {
  const { settings } = useSettings();
  const { say, available } = useSpeech();
  const qs = useClientValue<StressQuestion[]>(() => buildStressQuiz(WORDS, LENGTH["trong-am"], { stage: Math.max(2, settings.stage) }));
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  usePos(onPos, i, qs?.length);
  const q = qs?.[i];
  if (!qs || !q) return null;
  const options = Array.from({ length: q.syllables }, (_, k) => (k === 0 ? "Âm tiết 1 (đầu)" : k === q.syllables - 1 ? `Âm tiết ${k + 1} (cuối)` : `Âm tiết ${k + 1}`));
  return (
    <div>
      <ChoiceView
        key={q.id}
        label={`${q.syllables} âm tiết · ${q.vi}`}
        prompt={<span lang="en">{q.word} <span className="font-ipa text-base font-normal text-muted">/{q.plainIpa.replace(/^\/|\/$/g, "")}/</span></span>}
        options={options}
        correctIndex={q.answer - 1}
        explanation={
          <p className="flex flex-wrap items-center gap-2">
            Trọng âm: <Ipa ipa={q.ipa} />
            {available && <button type="button" className="btn-ghost" onClick={() => say(q.word)}><Icon name="volume" /> Nghe</button>}
          </p>
        }
        onDone={(correct, ms) => {
          save(q.id, correct, ms);
          const r = right + (correct ? 1 : 0);
          setRight(r);
          if (i + 1 >= qs.length) onDone(r, qs.length);
          else setI(i + 1);
        }}
      >
        {available && <button type="button" className="btn-ghost" onClick={() => say(q.word)}><Icon name="volume" /> Nghe từ (giọng của thiết bị)</button>}
      </ChoiceView>
    </div>
  );
}

const TOKEN_CLS = { good: "text-emerald-700 dark:text-emerald-300", close: "text-amber-700 underline decoration-wavy dark:text-amber-300", retry: "text-red-700 line-through dark:text-red-300" };

function ReadAloud({ onPos, onDone }: { onPos: OnPos; onDone: Done }) {
  const { settings } = useSettings();
  const { say, available } = useSpeech();
  const rec = useRecognizer();
  const list = useClientValue(() => shuffle(practiceSentences(WORDS, Math.max(1, settings.stage))).slice(0, LENGTH.cau));
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const [result, setResult] = useState<SentenceScore | null>(null);
  usePos(onPos, i, list?.length);
  const s = list?.[i];
  if (rec.supported === false) return <MicMissing />;
  if (!rec.supported || !list || !s) return null;

  const speak = async () => {
    const heard = await rec.listen();
    if (heard.length) setResult(scoreSentence(s.text, heard));
  };
  const next = () => {
    const ok = result?.grade === "good";
    if (result) save(s.id, ok);
    const r = right + (ok ? 1 : 0);
    setRight(r);
    setResult(null);
    if (i + 1 >= list.length) onDone(r, list.length);
    else setI(i + 1);
  };

  return (
    <div className="card space-y-4">
      <p className="text-xl font-semibold" lang="en">{s.text}</p>
      <div className="flex flex-wrap gap-2">
        {available && <button type="button" className="btn-ghost" onClick={() => say(s.text)}><Icon name="volume" /> Nghe mẫu</button>}
        <button type="button" className="btn-primary" onClick={() => (rec.listening ? rec.stop() : void speak())}>
          <Icon name={rec.listening ? "stop" : "mic"} /> {rec.listening ? "Đang nghe… bấm để dừng" : result ? "Đọc lại" : "Bấm rồi đọc"}
        </button>
      </div>
      {rec.error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{rec.error}</p>}
      {result && (
        <div role="status" className="space-y-2 rounded-xl bg-track/60 px-4 py-3 text-sm">
          <p className="font-semibold">{result.grade === "good" ? "Đọc tốt!" : result.grade === "close" ? "Khá rồi, chú ý các từ được đánh dấu." : "Thử lại, đọc chậm và rõ từng từ."} ({Math.round(result.score * 100)}%)</p>
          <p className="text-base" lang="en">
            {result.tokens.map((t, k) => (
              <span key={k} className={`${TOKEN_CLS[t.grade]} mr-1`} title={t.heard ? `nghe được: ${t.heard}` : "không nghe thấy"}>{t.word}</span>
            ))}
          </p>
          <p className="text-xs text-muted">Xanh: đúng · vàng gạch sóng: gần đúng · đỏ gạch ngang: thiếu hoặc sai. Máy nghe được: <span lang="en">&quot;{result.heard}&quot;</span></p>
        </div>
      )}
      <ActionBar>
        <button type="button" className={`${result ? "btn-primary" : "btn-ghost"} min-h-12 w-full`} onClick={next}>{result ? "Tiếp" : "Bỏ qua"}</button>
      </ActionBar>
    </div>
  );
}
