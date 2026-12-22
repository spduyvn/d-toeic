import type { Metadata } from "next";
import { Suspense } from "react";
import { ListeningPage } from "@/components/listening/listening-runner";

export const metadata: Metadata = { title: "Luyện nghe" };

export default function Page() {
  return (
    <Suspense fallback={<p className="text-slate-500">Đang tải…</p>}>
      <ListeningPage />
    </Suspense>
  );
}
