import type { CSSProperties } from "react";
import { ArrowRight, Smartphone } from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import { DemoButton } from "../demo-button";
import s from "./old.module.css";

/* The bottom of the old dark landing page (Dec 26), restored as it was:
   the closing banner on the misty meadow, then the footer. */

const wrap = "mx-auto w-full max-w-[80rem] px-5 md:px-10";
const knob = <span className={s.knob}><ArrowRight className="size-4" /></span>;

export function OldBottom() {
  return (
    <div className={s.page}>
      <Statuses />

      <footer className="border-t border-[var(--lp-rule)]">
        <div className={cn(wrap, "flex flex-col gap-3 pb-24 pt-8 text-sm md:pb-8 text-[var(--lp-ink-soft)] md:flex-row md:items-center md:justify-between")}>
          <Logo />
          <p>ეკრანებზე დემო მონაცემებია. ფოტოები: Unsplash. სატესტო გვერდი.</p>
        </div>
      </footer>
    </div>
  );
}

function Statuses() {
  return (
    <section id="start" className={cn(s.scene, "pb-16 pt-28 md:pb-20 md:pt-36")} style={{ "--veil": "linear-gradient(180deg, oklch(0.44 0.055 134), oklch(0.2 0.035 150 / 0.74) 16rem, oklch(0.16 0.03 152 / 0.84))" } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/photos/landing/misty-meadow.jpg" alt="" className={s.bg} />
      <div className={wrap}>
        <div className={cn(s.scene, s.glass, "flex flex-col items-start justify-between gap-8 p-8 md:flex-row md:items-end md:p-14")} style={{ "--veil": "linear-gradient(100deg, oklch(0.16 0.03 152 / 0.8) 25%, oklch(0.16 0.03 152 / 0.2))" } as CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/photos/landing/philodendron.jpg" alt="" className={s.bg} />
          <div>
            <h2 className={cn(s.display, "max-w-[14ch] text-5xl md:text-6xl")}>დაიწყეთ სისტემის ტესტირება</h2>
            <p className="mt-5 max-w-[44ch] leading-relaxed text-[var(--lp-ink-soft)]">გახსენით მართვის პანელი თბილისის დემო მონაცემებით ან სცადეთ თანამშრომლის საველე აპი.</p>
          </div>
          <div>
          <div className="flex flex-wrap gap-3">
            <DemoButton role="manager" className={cn(s.btn, s.btnWhite)}>პლატფორმის ნახვა {knob}</DemoButton>
            <DemoButton role="employee" className={cn(s.btn, s.btnGlass, "gap-2")}><Smartphone className="size-4" />მობილური დემო</DemoButton>
          </div>
          <p className="mt-4 text-sm text-[var(--lp-ink-soft)]">ერთი დაჭერით, რეგისტრაციის გარეშე · დემო მონაცემები</p>
          </div>
        </div>
      </div>
    </section>
  );
}
