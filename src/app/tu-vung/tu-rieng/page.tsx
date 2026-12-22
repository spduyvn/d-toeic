import type { Metadata } from "next";
import { CustomWordsPage } from "@/components/vocab/custom-words-page";

export const metadata: Metadata = { title: "Từ của tôi" };

export default function Page() {
  return <CustomWordsPage />;
}
