import type { Metadata } from "next";
import { ExamHome } from "@/components/exam/exam-home";

export const metadata: Metadata = { title: "Thi thử" };

export default function Page() {
  return <ExamHome />;
}
