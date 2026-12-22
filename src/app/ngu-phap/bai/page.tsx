import type { Metadata } from "next";
import { Suspense } from "react";
import { LessonPage } from "@/components/grammar/lesson-page";

export const metadata: Metadata = { title: "Bài ngữ pháp" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <LessonPage />
    </Suspense>
  );
}
