import type { Metadata } from "next";
import { GamesHome } from "@/components/games/games-home";

export const metadata: Metadata = { title: "Trò chơi từ vựng" };

export default function Page() {
  return <GamesHome />;
}
