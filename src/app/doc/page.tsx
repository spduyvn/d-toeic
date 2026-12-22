import type { Metadata } from "next";
import { ReadingHome } from "@/components/reading/reading-home";

export const metadata: Metadata = { title: "Đọc" };

export default function Page() {
  return <ReadingHome />;
}
