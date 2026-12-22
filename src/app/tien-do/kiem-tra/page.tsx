import type { Metadata } from "next";
import { Suspense } from "react";
import { StageTestPage } from "@/components/plan/stage-test-page";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Kiểm tra cuối chặng" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <StageTestPage />
    </Suspense>
  );
}
