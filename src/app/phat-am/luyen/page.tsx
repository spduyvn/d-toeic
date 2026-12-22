import type { Metadata } from "next";
import { Suspense } from "react";
import { PronunciationRunner } from "@/components/pronunciation/pronunciation-runner";

export const metadata: Metadata = { title: "Luyện phát âm" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <PronunciationRunner />
    </Suspense>
  );
}
