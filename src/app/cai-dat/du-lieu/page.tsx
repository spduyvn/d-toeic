import type { Metadata } from "next";
import { DataGuidePage } from "@/components/data-guide-page";

export const metadata: Metadata = { title: "Dữ liệu học được lưu thế nào" };

export default function Page() {
  return <DataGuidePage />;
}
