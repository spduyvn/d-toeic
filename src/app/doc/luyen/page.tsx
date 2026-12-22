import type { Metadata } from "next";
import { Suspense } from "react";
import { Part7Page } from "@/components/reading/part7-runner";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Luyện đọc" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Part7Page />
    </Suspense>
  );
}
