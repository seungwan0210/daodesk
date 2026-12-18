import type { Metadata, Viewport } from "next";
import { CloudBridge } from "@/components/CloudBridge";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    default: "DAO DESK",
    template: "%s · DAO DESK",
  },
  description: "DAO DESK. 다트 대회 엔트리, 업장 안내, 소식을 한곳에서 봅니다.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className="h-full">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500&display=swap"
        />
      </head>
      <body className="flex min-h-full flex-col antialiased">
        <CloudBridge />
        <SiteHeader />
        <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 sm:px-8">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
