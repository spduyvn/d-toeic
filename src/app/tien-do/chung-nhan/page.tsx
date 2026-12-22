import type { Metadata } from "next";
import { Suspense } from "react";
import { CertificatePage } from "@/components/plan/certificate-page";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Giấy chứng nhận" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <CertificatePage />
    </Suspense>
  );
}
