import type { Metadata } from "next";
import { Suspense } from "react";
import { LessonPage } from "@/components/grammar/lesson-page";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Bài ngữ pháp" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <LessonPage />
    </Suspense>
  );
}
