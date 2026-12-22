import type { Metadata } from "next";
import { Suspense } from "react";
import { TopicPage } from "@/components/vocab/topic-page";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Chủ đề từ vựng" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <TopicPage />
    </Suspense>
  );
}
