import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Tiến độ" };

export default function Page() {
  return <ComingSoon href="/tien-do/" />;
}
