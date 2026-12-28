import type { CSSProperties } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import { DemoButton } from "../demo-button";
import s from "./old.module.css";

/* The bottom of the old dark landing page (Dec 26), restored as it was:
   the misty-meadow closing section (now the three app packages), then the footer. */

const wrap = "mx-auto w-full max-w-[80rem] px-5 md:px-10";
const knob = <span className={s.knob}><ArrowRight className="size-4" /></span>;

export function OldBottom() {
  return (
    <div className={s.page}>
      <Packages />

      <footer className="border-t border-[var(--lp-rule)]">
        <div className={cn(wrap, "flex flex-col gap-3 pb-24 pt-8 text-sm md:pb-8 text-[var(--lp-ink-soft)] md:flex-row md:items-center md:justify-between")}>
          <Logo />
          <p>ეკრანებზე დემო მონაცემებია. ფოტოები: Unsplash. სატესტო გვერდი.</p>
        </div>
      </footer>
    </div>
  );
}

/* three app packages as glass buttons; each opens the demo side that fits it */
const PACKAGES: { tier: string; name: string; role: "manager" | "employee"; items: string[] }[] = [
  { tier: "მსუბუქი", name: "საკუთარი ბაღი / ეზო", role: "employee", items: ["QR ბირკები ეზოს ხეებისთვის", "მორწყვის შეხსენებები", "ჯანმრთელობის ჩანაწერები: დაზიანებული ან გამხმარი ხის შეტყობინება", "ზედმეტი ადმინისტრირების გარეშე"] },
  { tier: "ძირითადი", name: "გამწვანების კომპანია", role: "manager", items: ["ბრიგადისთვის დავალებების განაწილება", "„მანამდე / შემდეგ“ ფოტო-დადასტურება", "ხარჯების აღრიცხვა", "კლიენტისთვის მზა ანგარიშები"] },
  { tier: "სრული", name: "მუნიციპალიტეტი", role: "manager", items: ["პარკების, სკვერებისა და ხეების საერთო სტატისტიკა", "მრავალი გუნდის დავალებების კონტროლი", "შესრულებული სამუშაოების ფოტოების გადახედვა უბნების მიხედვით", "ადმინისტრატორებისა და მენეჯერების წვდომები"] },
];

function Packages() {
  return (
    <section id="start" className={cn(s.scene, "py-14 md:py-20")} style={{ "--veil": "linear-gradient(180deg, oklch(0.44 0.055 134), oklch(0.2 0.035 150 / 0.74) 16rem, oklch(0.16 0.03 152 / 0.84))" } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/photos/landing/misty-meadow.jpg" alt="" className={s.bg} />
      <div className={wrap}>
        <h2 className={cn(s.display, "max-w-[14ch] text-[2.4rem] sm:text-5xl lg:text-[3.75rem]")}>აპის პაკეტები</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PACKAGES.map((p) => (
            <article key={p.name} className={cn(s.glass, "flex flex-col items-start p-7")}>
              <span className={cn(s.chip, s.chipLeaf)}>{p.tier}</span>
              <span className="mt-5 block text-2xl font-semibold leading-tight tracking-[-0.02em]">{p.name}</span>
              <span className="mb-7 mt-5 block space-y-2.5">
                {p.items.map((it) => (
                  <span key={it} className="flex gap-2.5 text-sm leading-snug text-[var(--lp-ink-soft)]"><Check className="mt-0.5 size-4 shrink-0 text-[var(--lp-leaf)]" />{it}</span>
                ))}
              </span>
              <div className="mt-auto w-full border-t border-[var(--lp-rule)] pt-4 [&>span]:flex">
                <DemoButton role={p.role} className={cn(s.pack, "-mx-3 flex min-h-11 w-[calc(100%+1.5rem)] items-center justify-between gap-3 rounded-full py-0.5 pl-3 pr-0.5 font-semibold")}>დემოს ნახვა {knob}</DemoButton>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
