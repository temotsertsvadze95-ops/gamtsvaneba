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
        {children}
        <Toaster />
      </body>
    </html>
  );
}
