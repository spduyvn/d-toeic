import type { Metadata } from "next";
import { Suspense } from "react";
import { SessionPage } from "@/components/vocab/session-page";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Học từ vựng" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <SessionPage />
    </Suspense>
  );
}
