"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { getDb } from "@/db/schema";
import { saveTest } from "@/db/test-repo";
import type { BankItem } from "@/lib/placement/bank";
import { SKILL_NAMES, SKILLS } from "@/lib/skills";
import { buildStageTest, gradeStageTest, PASS_RATE, STAGE_TEST_LENGTH, STAGE_TEST_MIX, type StageTestResult } from "@/lib/placement/stage-test";
import { stageInfo } from "@/lib/plan/stages";
import { useSettings } from "../settings-provider";
import { BankQuestion } from "./bank-question";
import { ActionBar, FocusHeader, useScrollTop } from "../focus";

/** /tien-do/kiem-tra/?chang=N : bài kiểm tra cuối chặng, 30 câu, đạt 70% thì lên chặng sau. */
export function StageTestPage() {
  const raw = Number(useSearchParams()?.get("chang"));
  const stage = raw >= 1 && raw <= 4 ? raw : 1;
  return <StageTest key={stage} stage={stage} />;
}

function StageTest({ stage }: { stage: number }) {
  const { settings, update } = useSettings();
  const info = stageInfo(stage);
  const [items, setItems] = useState<BankItem[] | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [result, setResult] = useState<{ r: StageTestResult; id: number } | null>(null);

  useScrollTop(result);

  const done = async (correct: boolean) => {
    if (!items) return;
    const next = [...answers, correct];
    setAnswers(next);
    if (next.length < items.length) return;
    const r = gradeStageTest(stage, items, next);
    const id = await saveTest(getDb(), { kind: "stage", stage, at: Date.now(), items: items.map((i) => i.id), correct: next, result: r });
    setResult({ r, id });
  };

  if (result) {
    const { r, id } = result;
    const canAdvance = r.passed && settings.stage === stage && stage < 4;
    return (
      <section className="space-y-4">
        <FocusHeader title={`Kết quả · ${info?.name}`} exit="/tien-do/" />
        <div className={`card space-y-1 ${r.passed ? "border-emerald-400" : ""}`} role="status">
          <p className="text-3xl font-bold tabular-nums">
            {r.right}/{r.total}
          </p>
          <p>{r.passed ? "Đạt! Bạn đã hoàn thành chặng này." : `Chưa đạt (cần ${Math.ceil(r.total * PASS_RATE)} câu). Ôn thêm phần còn yếu rồi làm lại.`}</p>
        </div>
        <ul className="card grid grid-cols-2 gap-2 text-sm">
          {SKILLS.map((k) => (
            <li key={k}>
              {SKILL_NAMES[k]}: {r.bySkill[k].right}/{r.bySkill[k].total}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          {canAdvance && (
            <button type="button" className="btn-primary" onClick={() => void update({ stage: stage + 1 })}>
              Sang chặng {stage + 1}
            </button>
          )}
          {r.passed && <Link href={`/tien-do/chung-nhan/?id=${id}`} className={canAdvance ? "btn-ghost" : "btn-primary"}>Xem giấy chứng nhận</Link>}
          <Link href="/tien-do/" className="btn-ghost">Về Tiến độ</Link>
        </div>
        {r.passed && settings.stage > stage && <p className="text-sm text-emerald-700 dark:text-emerald-300">Đang học ở chặng {settings.stage}.</p>}
      </section>
    );
  }

  if (items) {
    const i = answers.length;
    const it = items[i];
    if (!it) return <p role="status">Đang chấm…</p>;
    return (
      <section className="space-y-4">
        <FocusHeader title={`Kiểm tra chặng ${stage}`} exit="/tien-do/" value={i} max={items.length} progressLabel="Tiến độ bài kiểm tra" confirm={i > 0 ? "Bài này không lưu giữa chừng: thoát bây giờ sẽ mất các câu đã làm." : undefined} />
        <BankQuestion key={it.id} id={it.id} label={`${SKILL_NAMES[it.skill]} · câu ${i + 1}/${items.length}`} onDone={done} />
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <FocusHeader title={`Kiểm tra cuối ${info?.name}`} exit="/tien-do/" />
      <div className="card space-y-2">
        <p>
          {STAGE_TEST_LENGTH} câu: {SKILLS.map((k) => `${STAGE_TEST_MIX[k]} ${SKILL_NAMES[k].toLowerCase()}`).join(", ")}, nội dung đến mức của chặng {stage}. Đúng từ {Math.round(PASS_RATE * 100)}% là đạt và nhận giấy chứng nhận.
        </p>
        <p className="text-muted">Khoảng 20 phút. Thoát giữa chừng thì bài không được lưu.</p>
      </div>
      <ActionBar><button type="button" className="btn-primary min-h-12 w-full" onClick={() => setItems(buildStageTest(stage, Math.floor(Math.random() * 2 ** 31)))}>Bắt đầu</button></ActionBar>
    </section>
  );
}
