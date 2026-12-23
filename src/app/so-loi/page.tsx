import type { Metadata } from "next";
import { MistakesPage } from "@/components/mistakes/mistakes-page";

export const metadata: Metadata = { title: "Sổ lỗi sai" };

export default function Page() {
  return <MistakesPage />;
}
