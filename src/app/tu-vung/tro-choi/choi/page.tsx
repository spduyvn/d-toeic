import type { Metadata } from "next";
import { Suspense } from "react";
import { GamePage } from "@/components/games/game-page";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Chơi" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <GamePage />
    </Suspense>
  );
}
