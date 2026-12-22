import type { Metadata } from "next";
import { ListeningHome } from "@/components/listening/listening-home";

export const metadata: Metadata = { title: "Nghe" };

export default function Page() {
  return <ListeningHome />;
}
