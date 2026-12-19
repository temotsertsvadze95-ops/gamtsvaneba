import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { MetaPills } from "@/components/common";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-forest text-forest-foreground">
      {/* low-key monstera leaves: dark, quiet and modern, so the heading and form read cleanly */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/photos/monstera-dark.jpg" alt="" aria-hidden className="absolute inset-0 size-full object-cover" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_80%_70%_at_50%_45%,transparent,oklch(0.09_0.015_152/0.75))]" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,oklch(0.12_0.02_152/0.5),transparent_45%,oklch(0.12_0.02_152/0.7))] md:bg-[linear-gradient(to_right,oklch(0.12_0.02_152/0.75),oklch(0.12_0.02_152/0.2)_60%,oklch(0.12_0.02_152/0.5))]" />
      <div className="relative mx-auto grid min-h-dvh max-w-sm content-center gap-8 px-4 py-10 md:max-w-5xl md:grid-cols-2 md:items-center md:gap-16 md:px-8">
        <div>
          <Logo className="text-lg" />
          <MetaPills className="mt-8 md:mt-12" items={["ტერიტორიები", "ხეები", "მოვლა"]} />
          <h1 className="mt-5 text-4xl leading-[1.1] md:text-6xl">
            მწვანე სივრცეების მართვა <ArrowRight className="inline size-8 align-[-0.1em] md:size-12" />
          </h1>
          <p className="mt-4 max-w-md text-forest-foreground/75 md:text-lg">მწვანე ზონების, ხეების და მოვლის სამუშაოების მართვის სისტემა</p>
        </div>
        <div className="w-full text-foreground md:max-w-sm md:justify-self-end">{children}</div>
      </div>
    </div>
  );
}
