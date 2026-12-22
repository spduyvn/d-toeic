import type { Metadata } from "next";
import { Suspense } from "react";
import { PronunciationRunner } from "@/components/pronunciation/pronunciation-runner";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Luyện phát âm" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <PronunciationRunner />
    </Suspense>
  );
}
