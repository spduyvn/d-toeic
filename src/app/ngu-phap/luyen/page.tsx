import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticePage } from "@/components/grammar/practice-page";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Luyện ngữ pháp" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <PracticePage />
    </Suspense>
  );
}
