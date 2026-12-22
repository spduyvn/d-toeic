import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamResultPage } from "@/components/exam/exam-result";

export const metadata: Metadata = { title: "Kết quả thi thử" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <ExamResultPage />
    </Suspense>
  );
}
