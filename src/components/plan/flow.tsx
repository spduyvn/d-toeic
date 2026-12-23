"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { FLOW_PARAM, type StepId } from "@/lib/plan/flow";

const Loader = () => <button type="button" disabled className="btn-primary min-h-12 flex-1">Đang xem việc kế tiếp…</button>;
// Tách riêng vì phần này cần ngân hàng ngữ pháp, nghe: ngoài mạch thì màn luyện không phải tải
const FlowNext = dynamic(() => import("./flow-next"), { ssr: false, loading: Loader });

/** Màn đang chạy trong mạch "Học hôm nay" (đường dẫn có `hom-nay=1`): thoát ra thì về trang Hôm nay. Trang dùng phải có Suspense. */
export function useFlow() {
  const on = useSearchParams()?.get(FLOW_PARAM) === "1";
  return { on, exit: (normal: string) => (on ? "/" : normal), title: (normal: string) => (on ? `Học hôm nay · ${normal}` : normal) };
}

/** Các nút cuối lượt: trong mạch thì dẫn sang việc kế tiếp, ngoài mạch thì giữ nút riêng của màn (`children`). */
export function FlowActions({ current, onAgain, children }: { current: StepId; onAgain?: () => void; children: ReactNode }) {
  return useFlow().on ? <FlowNext current={current} onAgain={onAgain} /> : children;
}
