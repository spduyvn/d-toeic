import type { Metadata } from "next";
import { Suspense } from "react";
import { SessionPage } from "@/components/vocab/session-page";

export const metadata: Metadata = { title: "Học từ vựng" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <SessionPage />
    </Suspense>
  );
}
