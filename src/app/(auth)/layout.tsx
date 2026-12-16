import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-forest text-forest-foreground">
      <div className="mx-auto grid min-h-dvh max-w-sm content-center gap-8 px-4 py-10 md:max-w-5xl md:grid-cols-2 md:items-center md:gap-16 md:px-8">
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
