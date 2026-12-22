import type { Metadata } from "next";
import { Suspense } from "react";
import { ListeningPage } from "@/components/listening/listening-runner";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Luyện nghe" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ListeningPage />
    </Suspense>
  );
}
