import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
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
      <Link href="/" className="absolute left-4 top-4 z-10 inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--hairline)] bg-white/5 pl-3.5 pr-4 text-sm text-forest-foreground/85 backdrop-blur-md transition-colors hover:bg-white/10 hover:text-forest-foreground md:left-8 md:top-6">
        <ArrowLeft className="size-4" />მთავარი გვერდი
      </Link>
      <div className="relative mx-auto grid min-h-dvh max-w-sm content-center gap-8 px-4 pb-10 pt-20 md:max-w-5xl md:py-10 md:grid-cols-2 md:items-center md:gap-16 md:px-8">
        <div>
          <Link href="/" aria-label="მთავარი გვერდი" className="flex w-fit"><Logo className="text-lg" /></Link>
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
