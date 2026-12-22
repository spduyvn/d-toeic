import type { Metadata } from "next";
import { ExamRunner } from "@/components/exam/exam-runner";

export const metadata: Metadata = { title: "Làm đề thi thử" };

export default function Page() {
  return <ExamRunner />;
}
