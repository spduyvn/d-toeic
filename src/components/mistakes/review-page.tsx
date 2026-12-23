"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { allMistakes } from "@/db/mistake-repo";
import { recordPracticeAnswer } from "@/db/practice-repo";
import { getDb } from "@/db/schema";
import { KIND_LABELS, mistakeItem } from "@/lib/mistakes/items";
import { INTERVALS, mistakePlan, REVIEWS_PER_DAY, type MistakeRow, type Reason } from "@/lib/mistakes/schedule";
import { FocusHeader, FocusLoading, SessionSummary } from "../focus";
import { BankQuestion } from "../plan/bank-question";
import { FlowActions, useFlow } from "../plan/flow";
import { EmptyState } from "../ui";
import { PendingReason } from "./reason-picker";

/** /so-loi/on/ : hỏi lại các câu đến hạn. Danh sách chốt lúc mở, mỗi câu hỏi đúng một lần trong lượt. */
export function MistakeReviewPage() {
  const flow = useFlow();
  const TITLE = flow.title("Ôn câu sai");
  const EXIT = flow.exit("/so-loi/");
  const [queue, setQueue] = useState<MistakeRow[] | null>(null);
  const [left, setLeft] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [round, setRound] = useState(0);
  const reason = useRef<Reason | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const rows = (await allMistakes(getDb())).filter((r) => mistakeItem(r.itemId));
      if (!alive) return;
      const plan = mistakePlan(rows, Date.now());
      const list = plan.today.length ? plan.today : plan.due.slice(0, REVIEWS_PER_DAY);
      setLeft(plan.due.length - list.length);
      setResults([]);
      setQueue(list);
    })();
    return () => {
      alive = false;
    };
  }, [round]);

  if (!queue) return <FocusLoading title={TITLE} exit={EXIT} />;
  if (queue.length === 0) {
    return (
      <section>
        <FocusHeader title={TITLE} exit={EXIT} />
        <div className="card">
          <EmptyState icon="checkCircle" action={<FlowActions current="mistakes"><Link href={EXIT} className="btn-primary">Về Sổ lỗi sai</Link></FlowActions>}>
            Hôm nay không còn câu sai nào đến hạn.
          </EmptyState>
        </div>
      </section>
    );
  }

  const step = results.length;
  const header = <FocusHeader title={TITLE} exit={EXIT} value={step} max={queue.length} progressLabel="Tiến độ lượt ôn" />;
  const r = queue[step];

  if (!r) {
    const right = results.filter(Boolean).length;
    const cleared = queue.filter((q, i) => results[i] && q.step + 1 >= INTERVALS.length).length;
    const again = queue.length - right;
    return (
      <section className="space-y-4">
        {header}
        <SessionSummary
          right={right}
          total={queue.length}
          actions={
            <FlowActions current="mistakes">
              <Link href={EXIT} className={left ? "btn-ghost min-h-12" : "btn-primary min-h-12 flex-1"}>Xong</Link>
              {left > 0 && <button type="button" className="btn-primary min-h-12 flex-1" onClick={() => setRound((n) => n + 1)}>Ôn tiếp {Math.min(left, REVIEWS_PER_DAY)} câu</button>}
            </FlowActions>
          }
        >
          <ul className="space-y-1 text-sm">
            {cleared > 0 && <li>{cleared} câu đã đúng đủ bốn lần và ra khỏi sổ.</li>}
            {right - cleared > 0 && <li>{right - cleared} câu đúng, sẽ hỏi lại sau lâu hơn.</li>}
            {again > 0 && <li>{again} câu còn sai, ngày mai hỏi lại.</li>}
          </ul>
        </SessionSummary>
      </section>
    );
  }

  const done = async (correct: boolean, ms?: number) => {
    await recordPracticeAnswer(getDb(), { source: r.kind, itemId: r.itemId, correct, ms, reason: correct ? undefined : reason.current });
    reason.current = undefined;
    setResults((prev) => [...prev, correct]);
  };

  return (
    <section className="space-y-4">
      {header}
      <BankQuestion
        key={`${round}:${r.itemId}`}
        id={mistakeItem(r.itemId)!.bankId}
        label={`${KIND_LABELS[r.kind]} · đã sai ${r.wrong} lần`}
        review
        after={(correct) => !correct && <PendingReason kind={r.kind} onPick={(x) => (reason.current = x)} />}
        onDone={done}
      />
    </section>
  );
}
