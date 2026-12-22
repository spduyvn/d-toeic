import type { Metadata } from "next";
import { VocabHome } from "@/components/vocab/vocab-home";

export const metadata: Metadata = { title: "Từ vựng" };

export default function Page() {
  return <VocabHome />;
}
