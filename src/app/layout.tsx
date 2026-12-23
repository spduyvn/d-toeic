import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { WordLookupProvider } from "@/components/english/word-lookup";
import { AppShell } from "@/components/app-shell";
import { DataGuardProvider } from "@/components/data-guard";
import { PwaProvider } from "@/components/pwa-provider";
import { SettingsProvider } from "@/components/settings-provider";
import { withBase } from "@/lib/base-path";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "d-toeic: học TOEIC từ 0 đến 650", template: "%s · d-toeic" },
  description: "Học TOEIC Listening & Reading từ 0 đến khoảng 650 điểm, dùng được cả khi không có mạng.",
  manifest: withBase("/manifest.webmanifest"),
  icons: {
    icon: [{ url: withBase("/icons/icon.svg"), type: "image/svg+xml" }],
    apple: withBase("/icons/apple-touch-icon.png"),
  },
  appleWebApp: { capable: true, title: "d-toeic", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1220" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <PwaProvider>
          <SettingsProvider>
            <DataGuardProvider>
              <WordLookupProvider>
                <AppShell>{children}</AppShell>
              </WordLookupProvider>
            </DataGuardProvider>
          </SettingsProvider>
        </PwaProvider>
      </body>
    </html>
  );
}
