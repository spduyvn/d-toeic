import type { Metadata } from "next";
import { GrammarHome } from "@/components/grammar/grammar-home";

export const metadata: Metadata = { title: "Ngữ pháp" };

export default function Page() {
  return <GrammarHome />;
}
