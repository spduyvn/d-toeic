import type { Metadata } from "next";
import { Suspense } from "react";
import { DuelPage } from "@/components/games/duel-page";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Đấu 60 giây" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <DuelPage />
    </Suspense>
  );
}
