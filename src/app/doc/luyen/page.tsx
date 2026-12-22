import type { Metadata } from "next";
import { Suspense } from "react";
import { Part7Page } from "@/components/reading/part7-runner";

export const metadata: Metadata = { title: "Luyện đọc" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <Part7Page />
    </Suspense>
  );
}
