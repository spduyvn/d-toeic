import type { Metadata } from "next";
import { ProgressPage } from "@/components/plan/progress-page";

export const metadata: Metadata = { title: "Tiến độ" };

export default function Page() {
  return <ProgressPage />;
}
