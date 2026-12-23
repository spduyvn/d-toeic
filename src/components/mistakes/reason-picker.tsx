"use client";

import { useState } from "react";
import { setMistakeReason } from "@/db/mistake-repo";
import { getDb } from "@/db/schema";
import { REASON_LABELS, reasonsFor, type MistakeKind, type Reason } from "@/lib/mistakes/schedule";

/** Hàng nút "vì sao sai", không bắt buộc. Bấm lại nút đang chọn để bỏ chọn. */
export function ReasonPicker({ kind, value, onPick }: { kind: MistakeKind; value?: Reason; onPick: (r: Reason | undefined) => void }) {
  return (
    <div role="group" aria-label="Vì sao sai?" className="mt-3 flex flex-wrap items-center gap-2 text-sm">
      <span aria-hidden>Vì sao sai?</span>
      {reasonsFor(kind).map((r) => (
        <button
          key={r}
          type="button"
          aria-pressed={value === r}
          onClick={() => onPick(value === r ? undefined : r)}
          className={`min-h-9 rounded-full border px-3 text-ink transition-colors ${value === r ? "border-brand-600 bg-brand-50 font-semibold dark:border-brand-500 dark:bg-brand-900" : "border-edge bg-surface hover:border-brand-500"}`}
        >
          {REASON_LABELS[r]}
        </button>
      ))}
    </div>
  );
}

/** Dùng khi câu chưa ghi vào sổ (ghi lúc bấm Tiếp): giữ lựa chọn tạm và báo ra ngoài. */
export function PendingReason({ kind, onPick }: { kind: MistakeKind; onPick: (r: Reason | undefined) => void }) {
  const [value, setValue] = useState<Reason>();
  return (
    <ReasonPicker
      kind={kind}
      value={value}
      onPick={(r) => {
        setValue(r);
        onPick(r);
      }}
    />
  );
}

/** Dùng khi câu đã ở trong sổ: ghi thẳng vào CSDL. */
export function SavedReason({ kind, itemId, value }: { kind: MistakeKind; itemId: string; value?: Reason }) {
  const [picked, setPicked] = useState(value);
  return (
    <ReasonPicker
      kind={kind}
      value={picked}
      onPick={(r) => {
        setPicked(r);
        void setMistakeReason(getDb(), itemId, r);
      }}
    />
  );
}
