import type { Metadata } from "next";
import { Suspense } from "react";
import { CertificatePage } from "@/components/plan/certificate-page";

export const metadata: Metadata = { title: "Giấy chứng nhận" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <CertificatePage />
    </Suspense>
  );
}
