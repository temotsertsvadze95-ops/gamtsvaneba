import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { PhotoScan } from "@/components/photo-scan";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-forest text-forest-foreground">
      {/* full-bleed scanned seedling; the heading sits on the dark upper half of the photo */}
      <PhotoScan photo="sprout" align="xMidYMax" className="absolute inset-0" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,oklch(0.12_0.02_152/0.35),transparent_40%,oklch(0.12_0.02_152/0.6))] md:bg-[linear-gradient(to_right,oklch(0.12_0.02_152/0.55),transparent_55%,oklch(0.12_0.02_152/0.4))]" />
      <div className="relative mx-auto grid min-h-dvh max-w-sm content-center gap-8 px-4 py-10 md:max-w-5xl md:grid-cols-2 md:items-center md:gap-16 md:px-8">
        <div>
          <Logo className="text-lg" />
          <h1 className="mt-8 text-4xl leading-[1.08] md:mt-12 md:text-6xl">
            მწვანე სივრცეების მართვა <ArrowRight className="inline size-8 align-[-0.1em] text-lime md:size-12" strokeWidth={2.5} />
          </h1>
          <p className="mt-4 max-w-md text-forest-foreground/75 md:text-lg">მწვანე ზონების, ხეების და მოვლის სამუშაოების მართვის სისტემა</p>
        </div>
        <div className="w-full text-foreground md:max-w-sm md:justify-self-end">{children}</div>
      </div>
    </div>
  );
}
