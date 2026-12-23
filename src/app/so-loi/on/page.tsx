import type { Metadata } from "next";
import { MistakeReviewPage } from "@/components/mistakes/review-page";

export const metadata: Metadata = { title: "Ôn câu sai" };

export default function Page() {
  return <MistakeReviewPage />;
}
