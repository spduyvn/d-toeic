import type { Metadata } from "next";
import { Suspense } from "react";
import { StageTestPage } from "@/components/plan/stage-test-page";

export const metadata: Metadata = { title: "Kiểm tra cuối chặng" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <StageTestPage />
    </Suspense>
  );
}
