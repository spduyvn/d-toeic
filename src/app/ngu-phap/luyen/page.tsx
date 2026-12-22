import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticePage } from "@/components/grammar/practice-page";

export const metadata: Metadata = { title: "Luyện ngữ pháp" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <PracticePage />
    </Suspense>
  );
}
