import type { Metadata, Viewport } from "next";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "გამწვანება — მწვანე სივრცეების მართვა", template: "%s · გამწვანება" },
  description: "მწვანე ზონების, ხეების და მოვლის სამუშაოების მართვის სისტემა",
};

export const viewport: Viewport = {
  themeColor: "#2f855a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ka">
      <body>
        {/* lens for the glass cards' backdrop: magnifies what is behind a card and bends it at the rim (Chromium; other browsers skip it) */}
        <svg aria-hidden className="absolute size-0">
          <filter id="glass-lens" primitiveUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
            <feImage href="/glass-lens.svg" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale="0.12" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
