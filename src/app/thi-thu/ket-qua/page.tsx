import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamResultPage } from "@/components/exam/exam-result";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Kết quả thi thử" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ExamResultPage />
    </Suspense>
  );
}
