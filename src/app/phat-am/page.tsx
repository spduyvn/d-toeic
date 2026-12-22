import type { Metadata } from "next";
import { PronunciationHome } from "@/components/pronunciation/pronunciation-home";

export const metadata: Metadata = { title: "Phát âm" };

export default function Page() {
  return <PronunciationHome />;
}
