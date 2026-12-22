import type { Metadata } from "next";
import { Suspense } from "react";
import { TopicPage } from "@/components/vocab/topic-page";

export const metadata: Metadata = { title: "Chủ đề từ vựng" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <TopicPage />
    </Suspense>
  );
}
