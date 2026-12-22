import type { Metadata } from "next";
import { PlacementPage } from "@/components/plan/placement-page";

export const metadata: Metadata = { title: "Xếp lớp" };

export default function Page() {
  return <PlacementPage />;
}
