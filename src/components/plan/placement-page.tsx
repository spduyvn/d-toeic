"use client";

import Link from "next/link";
import { useState } from "react";
import { getDb } from "@/db/schema";
import { saveTest } from "@/db/test-repo";
import { answer, nextItem, PLACEMENT_LENGTH, placementDone, placementResult, startPlacement, type PlacementResult, type PlacementState } from "@/lib/placement/adaptive";
import { bankItem, SKILL_NAMES, SKILLS, type BankItem } from "@/lib/placement/bank";
import { stageInfo } from "@/lib/plan/stages";
import { useSettings } from "../settings-provider";
import { BankQuestion } from "./bank-question";

/** /tien-do/xep-lop/ : bài xếp lớp thích ứng 24 câu. Không lưu giữa chừng (làm khoảng 15 phút). */
export function PlacementPage() {
  const { settings, update } = useSettings();
  const [state, setState] = useState<PlacementState | null>(null);
  const [item, setItem] = useState<BankItem | null>(null);
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [applied, setApplied] = useState(false);

  const begin = () => {
    const s = startPlacement();
    setState(s);
    setItem(nextItem(s, Math.random));
    setResult(null);
    setApplied(false);
  };

  const done = async (correct: boolean) => {
    if (!state || !item) return;
    const s = answer(state, item, correct);
    const next = placementDone(s) ? null : nextItem(s, Math.random);
    setState(s);
    if (next) {
      setItem(next);
      return;
    }
    const r = placementResult(s);
    setItem(null);
    await saveTest(getDb(), { kind: "placement", stage: r.stage, at: Date.now(), items: s.asked.map((a) => a.id), correct: s.asked.map((a) => a.correct), result: r });
    setItem(null);
    setResult(r);
  };

  if (result) {
    const info = stageInfo(result.stage);
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-bold">Kết quả xếp lớp</h1>
        <div className="card space-y-2">
          <p className="text-sm text-slate-500 dark:text-slate-400">Nên bắt đầu ở</p>
          <p className="text-xl font-semibold">{info?.name}</p>
          <p className="text-sm">{info?.summary}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">Trình độ ước lượng khoảng {result.score} điểm (thang 10-990). Đây là ước lượng từ 24 câu, chỉ dùng để chọn chặng.</p>
        </div>
        <div className="card">
          <h2 className="font-semibold">Theo kỹ năng</h2>
          <ul className="mt-2 grid grid-cols-2 gap-2 text-sm">
            {SKILLS.map((k) => (
              <li key={k}>
                {SKILL_NAMES[k]}: đúng {result.bySkill[k].right}/{result.bySkill[k].total}
              </li>
            ))}
          </ul>
        </div>
        {applied || settings.stage === result.stage ? (
          <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
            Đang học ở chặng {result.stage}. Từ mới, bài ngữ pháp và bài nghe gợi ý sẽ theo chặng này.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={() => void update({ stage: result.stage }).then(() => setApplied(true))}>
              Học ở chặng {result.stage}
            </button>
            <span className="self-center text-sm text-slate-500 dark:text-slate-400">Hiện đang ở chặng {settings.stage}.</span>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Link href="/" className="btn-primary">Về Hôm nay</Link>
          <Link href="/tien-do/" className="btn-ghost">Xem lộ trình</Link>
        </div>
      </section>
    );
  }

  if (state && !item && !result) return <p role="status">Đang chấm…</p>;

  if (state && item) {
    const i = state.asked.length;
    return (
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-lg font-bold">Xếp lớp</h1>
          <Link href="/tien-do/" className="text-sm text-slate-500 underline dark:text-slate-400">Thoát</Link>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-label="Tiến độ bài xếp lớp" aria-valuemin={0} aria-valuemax={PLACEMENT_LENGTH} aria-valuenow={i}>
          <div className="h-full bg-brand-600 transition-[width]" style={{ width: `${(i / PLACEMENT_LENGTH) * 100}%` }} />
        </div>
        <BankQuestion key={item.id} id={item.id} label={`${SKILL_NAMES[bankItem(item.id)?.skill ?? "vocab"]} · câu ${i + 1}/${PLACEMENT_LENGTH}`} onDone={(c) => void done(c)} />
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Bài xếp lớp</h1>
      <div className="card space-y-2 text-sm">
        <p>
          {PLACEMENT_LENGTH} câu xoay vòng Từ vựng, Ngữ pháp, Nghe, Đọc, mất khoảng 15 phút. Câu sau khó hơn nếu bạn làm đúng, dễ hơn nếu làm sai, nên không cần lo khi gặp câu khó.
        </p>
        <p>Có câu nghe: dùng tai nghe hoặc loa. Không biết thì chọn đại, đừng tra cứu, để kết quả đúng với trình độ.</p>
        <p className="text-slate-500 dark:text-slate-400">Thoát giữa chừng thì bài không được lưu.</p>
      </div>
      <button type="button" className="btn-primary" onClick={begin}>Bắt đầu</button>
    </section>
  );
}
