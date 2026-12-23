import type { Metadata } from "next";
import { Suspense } from "react";
import { MistakeReviewPage } from "@/components/mistakes/review-page";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Ôn câu sai" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <MistakeReviewPage />
    </Suspense>
  );
}
