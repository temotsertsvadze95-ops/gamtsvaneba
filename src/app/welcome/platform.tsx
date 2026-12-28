"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import { Check, ClipboardCheck, LayoutDashboard, ListChecks, Map, RotateCcw, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { ParkMap, type Pin } from "./park-map";
import { Care, STATUS, TaskBadge, type Status } from "./status";
import s from "./welcome.module.css";

/* demo data: three Vake Park zones; pins use the app's four health states, watering is a care line */
const ZONE_DATA: { x: number; y: number; id: string; status: Status; care: string; name: string; note: string }[] = [
  { x: 44, y: 52, id: "ზონა A", status: "healthy", care: "მორწყვა გრაფიკით · 3 დღეში", name: "ცენტრალური ხეივანი", note: "ბოლო შემოწმება 2 დღის წინ. მოვლა გრაფიკით მიდის." },
  { x: 68, y: 13, id: "ზონა B", status: "newly_planted", care: "საჭიროებს მორწყვას დღეს", name: "ახალი ნერგები", note: "მორწყვა დაევალა ლევან მაისურაძეს, ვადა დღეს." },
  { x: 22, y: 84, id: "ზონა C", status: "damaged", care: "მორწყვა 5 დღეში", name: "ნეკერჩხლის ხეივანი", note: "მოთხოვნილია არბორისტის დათვალიერება და შესაძლო ჩანაცვლება." },
];
const ZONES: (Pin & (typeof ZONE_DATA)[number])[] = ZONE_DATA.map((z) => ({ ...z, label: STATUS[z.status].label, color: STATUS[z.status].color }));

const KPIS = [
  { label: "აღრიცხული ხეები", value: "120", sub: "8 ტერიტორიაზე" },
  { label: "ღია დავალებები", value: "33", sub: "5 მიმდინარე" },
  { label: "დასრულებული დავალებები", value: "45", sub: "ყველა ფოტოთი" },
];

/* crew rows show task review state only, never a health colour */
const CREW: { task: string; who: string; state: "pending" | "approved" | "rework" }[] = [
  { task: "მორწყვა · ზონა B", who: "ლევან მ. · 18 ხე", state: "pending" },
  { task: "გასხვლა · ზონა A", who: "ანა ჯ. · T-00319", state: "approved" },
  { task: "ნერგის ჩანაცვლება · ზონა C", who: "დავით გ. · T-00911", state: "rework" },
];

export function Dashboard() {
  const [sel, setSel] = useState("ზონა A");
  const zone = ZONES.find((z) => z.id === sel)!;
  const nav = [LayoutDashboard, Map, ListChecks, ClipboardCheck, Users];
  return (
    <div className={cn(s.sage, s.dark, "overflow-hidden")}>
      <div className="flex flex-wrap items-center gap-3 border-b border-[var(--lp-rule)] px-5 py-3">
        <span className="flex gap-1.5" aria-hidden>{[0, 1, 2].map((i) => <i key={i} className="size-2.5 rounded-full bg-white/20" />)}</span>
        <p className="min-w-0 truncate text-xs text-[var(--lp-ink-soft)]">გამწვანება · მართვის პანელი · ვაკე-საბურთალო</p>
        <span className="ml-auto flex items-center gap-2">
          <span className="hidden items-center gap-1.5 text-xs text-[var(--lp-ink-soft)] sm:flex">
            <span className="relative flex size-2"><span className={cn("absolute inset-0 rounded-full bg-[var(--lp-leaf)]", s.ping)} /><span className="relative size-2 rounded-full bg-[var(--lp-leaf)]" /></span>
            სინქრონიზებულია
          </span>
          <span className="rounded-full bg-[oklch(0.2_0.008_300)] whitespace-nowrap px-3 py-1 text-xs font-semibold text-white">დემო მონაცემები</span>
        </span>
      </div>
      <div className="flex">
        <aside className="hidden shrink-0 flex-col items-center gap-2 border-r border-[var(--lp-rule)] px-3 py-4 md:flex" aria-hidden>
          {nav.map((I, i) => (
            <span key={i} className={cn(s.dot, "size-10 cursor-default", i === 0 ? "border-transparent bg-[oklch(0.2_0.008_300)] text-white" : "opacity-60")}><I className="size-4" /></span>
          ))}
        </aside>
        <div className="min-w-0 flex-1 space-y-3 p-3 md:p-4">
          <dl className="grid gap-2 sm:grid-cols-3 sm:gap-3">
            {KPIS.map((k) => (
              <div key={k.label} className={cn(s.glassSoft, "flex items-center justify-between gap-3 px-4 py-2.5 sm:block sm:p-4")}>
                <dt className="text-xs text-[var(--lp-ink-soft)]">{k.label}</dt>
                <dd className="whitespace-nowrap text-xl font-light tabular-nums tracking-tight sm:mt-1 sm:text-3xl">{k.value}</dd>
                <dd className="hidden text-xs font-semibold sm:block">{k.sub}</dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className={cn(s.glassSoft, "overflow-hidden p-1.5")}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
                <p className="mr-auto font-medium">ვაკის პარკი · დააჭირე ზონას</p>
                {ZONES.map((z) => (
                  <span key={z.id} className="flex items-center gap-1.5 text-xs text-[var(--lp-ink-soft)]"><i className="size-2 rounded-full ring-1 ring-white/60" style={{ background: z.color }} />{z.label}</span>
                ))}
              </div>
              <ParkMap pins={ZONES} selected={sel} onSelect={setSel} />
              <div key={zone.id} className={cn("border-t border-[var(--lp-rule)] p-4", s.fade)} aria-live="polite">
                <div className="flex items-center justify-between gap-3 text-xs font-semibold tabular-nums">
                  <span className="flex items-center gap-2"><i className="size-2 rounded-full ring-1 ring-white/60" style={{ background: zone.color }} />{zone.label}</span>
                </div>
                <p className="mt-1.5 font-medium">{zone.id} — {zone.name}</p>
                <Care className="mt-1">{zone.care}</Care>
                <p className="mt-0.5 text-sm text-[var(--lp-ink-soft)]">{zone.note}</p>
              </div>
            </div>

            <div className={cn(s.glassSoft, "hidden self-start p-4 sm:block")}>
              <p className="font-medium">თანამშრომლების დავალებები</p>
              <ul className="mt-3 space-y-2.5">
                {CREW.map((c) => (
                  <li key={c.task} className={cn(s.tile, "flex items-center justify-between gap-3 p-3.5")}>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{c.task}</span>
                      <span className="block text-xs tabular-nums text-[var(--lp-ink-soft)]">{c.who}</span>
                    </span>
                    <TaskBadge state={c.state} className="shrink-0" />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* mobile photo proof: before/after slider with the manager's confirmation */
export function Proof() {
  const [split, setSplit] = useState(50);
  const [verdict, setVerdict] = useState<"approved" | "rework" | null>(null);
  return (
    <div className="mx-auto w-full max-w-[19rem]">
      <div className={s.phone}>
        <div className={s.screen}>
          <div className={s.notch} />
          <div className="relative flex h-full flex-col isolate">
            <Image src="/photos/landing/sprout-dark.jpg" alt="" fill sizes="19rem" className="-z-10 object-cover brightness-[0.5]" />
            <div className={cn("h-[56%]", s.compare)} style={{ "--split": `${split}%` } as CSSProperties}>
              <Image src="/photos/field/dried-0.jpg" alt="მანამდე: მოვლამდე" fill sizes="19rem" />
              <Image src="/photos/field/sapling-1.jpg" alt="შემდეგ: მოვლილი ნერგი" fill sizes="19rem" className={s.compareAfter} />
              <div className={s.compareHandle} />
              <span className={cn("absolute bottom-3 left-3 bg-black/35 backdrop-blur-sm", s.chip)}>მანამდე</span>
              <span className={cn("absolute bottom-3 right-3 bg-black/35 backdrop-blur-sm", s.chip)}>შემდეგ</span>
              <input type="range" min={10} max={90} value={split} onChange={(e) => setSplit(Number(e.target.value))} className={s.compareRange} aria-label="მანამდე და შემდეგ შედარების სლაიდერი" />
            </div>
            <div className="flex flex-1 flex-col p-4 text-sm">
              <p className="text-xs tabular-nums text-[var(--lp-ink-soft)]">ფოტო-კონტროლი · #TK-209</p>
              <p className="mt-1 font-medium">მანამდე / შემდეგ შედარება</p>
              <p className="mt-0.5 text-xs text-[var(--lp-ink-soft)]">გაასრიალეთ შესადარებლად</p>
              <div className="mt-2">
                <TaskBadge state={verdict ?? "pending"} />
              </div>
              <div className="mt-auto flex gap-2" key={verdict ?? "open"}>
                {verdict ? (
                  <>
                    <p className={cn("flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white/15 text-center font-semibold", s.fade)}>
                      {verdict === "approved" ? <><Check className="size-4 shrink-0 text-[var(--lp-leaf)]" />დამტკიცდა</> : <><RotateCcw className="size-4 shrink-0 text-[var(--lp-amber)]" />დაბრუნდა შემსრულებელთან</>}
                    </p>
                    <button type="button" onClick={() => setVerdict(null)} className="min-h-11 rounded-full px-3 text-xs font-semibold text-[var(--lp-ink-soft)] underline underline-offset-4 hover:text-[var(--lp-ink)]">გაუქმება</button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => setVerdict("approved")} className="flex min-h-11 flex-[1.3] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--lp-ink)] px-3 text-[0.8125rem] font-semibold text-[oklch(0.22_0.04_150)]"><Check className="size-3.5 shrink-0" />დადასტურება</button>
                    <button type="button" onClick={() => setVerdict("rework")} className="min-h-11 flex-1 whitespace-nowrap rounded-full border border-white/30 px-3 text-[0.8125rem] font-semibold">შესწორება</button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
