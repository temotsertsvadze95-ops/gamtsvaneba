import "@fontsource/noto-sans-georgian/300.css";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, MapPin, Play, UserCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import { DemoButton } from "./welcome/demo-button";
import { Badge, Care } from "./welcome/status";
import { Photo } from "./welcome/photo";
import { Dashboard, Proof } from "./welcome/platform";
import { OldBottom } from "./welcome/old/bottom";
import { Workflow } from "./welcome/workflow";
import { MobileCta } from "./welcome/mobile-cta";
import { MobileMenu } from "./welcome/mobile-menu";
import s from "./welcome/welcome.module.css";

const LEDE = "ერთიანი ვებ-დაშბორდი და მობილური აპლიკაცია მუნიციპალიტეტისთვის: ხეების QR აღრიცხვა, ჯანმრთელობის ისტორია, მორწყვის გრაფიკი და თანამშრომელთა დავალებები ფოტო-დადასტურებით.";

export const metadata: Metadata = {
  // the root layout's title template skips a page in its own segment
  title: "ქალაქის გამწვანების ჭკვიანი მართვა · გამწვანება",
  description: LEDE,
};

const pad = "px-5 md:px-10";
const NAV: [string, string][] = [["#workflow", "როგორ მუშაობს"], ["#platform", "პლატფორმა"], ["#start", "პაკეტები"]];
const knob = <span className={s.knob}><ArrowRight className="size-4" /></span>;


export default function WelcomePage() {
  return (
    <div className={s.page}>
      <header className="fixed inset-x-0 top-4 z-30 px-4">
        <div className={cn(s.navGlass, s.dark, "mx-auto flex h-14 max-w-[64rem] items-center justify-between gap-4 rounded-full py-1.5 pl-4 pr-1.5")}>
          <Link href="/" aria-label="გამწვანება, მთავარი" className="flex min-h-11 items-center"><Logo /></Link>
          <nav className="hidden items-center gap-1 text-sm text-[var(--lp-ink-soft)] md:flex" aria-label="გვერდის ნაწილები">
            {NAV.map(([h, t]) => (
              <a key={h} href={h} className="flex min-h-11 items-center px-3 hover:text-[var(--lp-ink)]">{t}</a>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <MobileMenu links={NAV} />
            <Link href="/login" className="hidden min-h-11 items-center px-3 md:flex text-sm text-[var(--lp-ink-soft)] underline-offset-4 hover:text-[var(--lp-ink)] hover:underline">შესვლა</Link>
            <DemoButton role="manager" className={cn(s.btn, s.btnWhite, s.btnSm)}>დემო</DemoButton>
          </div>
        </div>
      </header>

      <main className={s.board}>
        <Hero />
        <ScanSteps />
        <Platform />
        <div className="grid gap-[inherit] xl:grid-cols-2">
          <ProofSlide />
          <ControlSlide />
        </div>
      </main>
      <OldBottom />
      <MobileCta />

    </div>
  );
}

/* ---------- hero: a framed wall of leaves, an inset green glass card; the scanning phone breaks out of its right edge ---------- */
function Hero() {
  return (
    <section id="top" className={cn(s.slide, s.scene, s.dark, "flex min-h-[100svh] items-center justify-center bg-[oklch(0.44_0.055_134)] px-3 pb-12 pt-24 md:px-10 md:pt-28")} style={{ "--veil": "linear-gradient(180deg, oklch(0.42 0.055 132 / 0.82), oklch(0.46 0.06 130 / 0.62) 45%, oklch(0.4 0.055 134 / 0.8))" } as CSSProperties}>
        <Photo src="/photos/landing/linden-leaves.jpg" preload className="inset-0 -z-10" />

        <div className={cn(s.glass, "relative grid w-full max-w-[62rem] items-center gap-12 rounded-[1.5rem] px-6 py-10 md:grid-cols-[minmax(0,1fr)_12.5rem] md:py-12 md:pl-14 md:pr-0 lg:grid-cols-[minmax(0,1fr)_14rem]")}>
          <div>
            <p className="flex items-center gap-2.5 text-sm font-medium text-[var(--lp-leaf)]"><span aria-hidden className="size-1.5 rounded-full bg-current" />ჭკვიანი გამწვანების პლატფორმა</p>
            <h1 className={cn(s.display, "mt-6 max-w-[13ch] text-[2.6rem] sm:text-5xl lg:text-[3.6rem]")}>გამწვანების ჭკვიანი მართვა</h1>
            <p className="mt-6 max-w-[40ch] text-base leading-[1.65] text-[var(--lp-ink-soft)] md:text-lg">ხეების QR აღრიცხვა, მორწყვის გრაფიკები და საველე გუნდების კონტროლი ერთ პლატფორმაზე.</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <DemoButton role="manager" className={cn(s.btn, s.btnWhite)}>პლატფორმის ნახვა {knob}</DemoButton>
              <a href="#workflow" className={cn(s.btn, s.btnGlass, s.btnFrost, "gap-2")}><Play className="size-4" />როგორ მუშაობს</a>
            </div>
            <p className="mt-5 flex items-center gap-2.5 text-sm text-[var(--lp-ink-soft)]"><span aria-hidden className="size-1.5 rounded-full bg-current" />ერთი დაწკაპუნებით, რეგისტრაციის გარეშე</p>
          </div>
          <div className="relative z-10 md:-mr-12 lg:-mr-20"><HeroPhone /></div>
        </div>
    </section>
  );
}

/* the phone mid-scan: a wet leaf under the QR finder with a sweeping line, the tree card, a live badge off its edge */
function HeroPhone() {
  return (
    <div className="relative mx-auto w-full max-w-[16rem] md:max-w-none">
      <div className={s.phone}>
        <div className={s.screen}>
          <div className={s.notch} />
          <Photo src="/photos/landing/sapling-bokeh.jpg" alt="ნერგი სკანირებისას" sizes="20rem" className="inset-0 -z-10" imgClassName="object-[50%_45%]" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,oklch(0.2_0.04_150/0.35),transparent_35%,oklch(0.16_0.04_150/0.6)_78%)]" />
          <p className="absolute inset-x-0 top-12 text-center text-sm">სკანირება</p>
          <div className="absolute inset-x-[20%] top-[24%] aspect-square">
            <div className={s.finder} />
            <div className={s.scanLine} />
          </div>
          <div className={cn(s.glass, "absolute inset-x-2.5 bottom-2.5 rounded-[1.9rem] p-3.5")}>
            <p className="text-xs tabular-nums text-[var(--lp-ink-soft)]">ხის ბარათი · QR T-00482</p>
            <p className="mt-1 text-xl font-light">წვრილფოთოლა ცაცხვი</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge status="healthy" />
              <Care>მორწყული 12 სთ წინ</Care>
            </div>
          </div>
        </div>
      </div>

      <LeafScan className="absolute -left-[13.5rem] top-[4%] hidden w-[15rem] translate-x-3.5 translate-y-3.5 lg:block" />
    </div>
  );
}

/* the old hero's leaf scan: a cut-out leaf under reticle rings, a scan band and two telemetry callouts */
function LeafScan({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none aspect-square", className)}>
      <div aria-hidden className="absolute inset-[6%] rounded-full border border-white/70" />
      <div aria-hidden className="absolute inset-[20%] rounded-full border border-white/55 bg-white/10" />
      <div className={cn(s.leaf, "absolute inset-[18%] rotate-[-28deg]")}>
        <Photo src="/photos/landing/leaf-cutout.png" alt="ცაცხვის ფოთოლი სკანირებისას" sizes="17rem" className="inset-0" imgClassName="object-contain" />
      </div>

      {/* callouts: a hairline from a node on the leaf to the label */}
      <Care className="absolute bottom-[calc(64%+0.4rem)] right-[92%] whitespace-nowrap text-[0.8125rem] font-medium tracking-[0.01em] text-white/85">მორწყვა 48 სთ-ში</Care>
      <i aria-hidden className={cn(s.node, "left-[34%] top-[36%]")} />
      <i aria-hidden className="absolute left-[-40%] top-[36%] h-px w-[74%] bg-white/70" />
      <span className="absolute bottom-[calc(22%+0.4rem)] right-[88%] whitespace-nowrap text-[0.8125rem] font-medium tabular-nums tracking-[0.01em] text-white/85">T-00482 · Tilia cordata</span>
      <i aria-hidden className={cn(s.node, "left-[46%] top-[78%] [--d:1.4s]")} />
      <i aria-hidden className="absolute left-[-40%] top-[78%] h-px w-[86%] bg-white/70" />

      <p className={cn(s.bracket, "absolute -bottom-[10%] left-1/2 -translate-x-1/2")}>სკანირება</p>
    </div>
  );
}

/* ---------- the earlier workflow slide: white, plum side band with the vertical title ---------- */
function ScanSteps() {
  return (
    <section id="workflow" className={cn(s.slide, "grid scroll-mt-24 md:grid-cols-[5.5rem_minmax(0,1fr)]")}>
      <div aria-hidden className={cn(s.verdant, "hidden items-end justify-center pb-8 md:flex")}>
        <span className={cn(s.vertical, "text-[3.4rem] font-extrabold leading-none tracking-[-0.04em] text-white")}>როგორ მუშაობს</span>
      </div>
      <div className={cn(pad, "py-14 md:py-20")}>
        <div className="mb-8 grid gap-6 md:mb-9 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end">
          <h2 className={cn(s.display, "max-w-[16ch] text-[2.4rem] sm:text-5xl lg:text-[3.75rem]")}>ერთი სკანირებიდან დადასტურებულ სამუშაომდე</h2>
          <p className="leading-relaxed text-[var(--lp-ink-soft)]">აირჩიეთ ნაბიჯი და ნახეთ, როგორ მუშაობენ საველე თანამშრომლები და მენეჯერები ერთიან სისტემაში.</p>
        </div>
        <Workflow pills />
      </div>
    </section>
  );
}

/* ---------- web dashboard: sage glass over a canopy photo ---------- */
function Platform() {
  return (
    <section id="platform" className={cn(s.slide, s.scene, s.dark, "scroll-mt-24 py-14 md:py-20")} style={{ "--veil": "linear-gradient(180deg, oklch(0.24 0.04 145 / 0.78), oklch(0.24 0.04 145 / 0.45) 30%, oklch(0.24 0.04 145 / 0.55))" } as CSSProperties}>
      <Photo src="/photos/landing/treetops.jpg" className="inset-0 -z-10" />
      <div className={pad}>
        <div className="mb-10 grid gap-6 md:mb-14 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-end">
          <h2 className={cn(s.display, "max-w-[14ch] text-[2.4rem] sm:text-5xl lg:text-[3.75rem]")}>ვებ-დაშბორდი და მობილური აპი</h2>
          <p className="leading-relaxed">დააჭირეთ პარკის ზონებს რუკაზე სტატუსის სანახავად და გამოსცადეთ „მანამდე / შემდეგ“ ფოტო-კონტროლის სლაიდერი.</p>
        </div>
        <Dashboard />
      </div>
    </section>
  );
}

/* ---------- before / after: the plum slide ---------- */
function ProofSlide() {
  return (
    <section className={cn(s.slide, s.verdant, s.dark, "grid items-center gap-10 px-5 py-14 sm:grid-cols-[minmax(0,1fr)_17.5rem] md:px-10 md:py-20")}>
      <div>
        <h2 className={cn(s.display, "text-[2.4rem] md:text-5xl xl:max-[1399px]:text-[2.6rem]")}>მანამდე / შემდეგ შედარება</h2>
        <p className="mt-5 max-w-[40ch] leading-relaxed text-[var(--lp-ink-soft)]">სამუშაოს დასრულების შემდეგ თანამშრომელი ტვირთავს ფოტო-დადასტურებას. გაასრიალეთ შესადარებლად.</p>
      </div>
      <Proof />
    </section>
  );
}

/* ---------- what the photo proves: a deck list slide with a plane-tree canopy strip ---------- */
function ControlSlide() {
  const facts = [[Clock, "ფოტოს თან ინახება ატვირთვის დრო და ავტორი"], [MapPin, "ხეს QR ბირკით პოულობთ, ფოტო დავალებას ებმება"], [UserCheck, "მენეჯერი ხედავს ყველა ანგარიშს ერთ რიგში"]] as const;
  return (
    <section className={cn(s.slide, "flex flex-col py-14 md:py-20")}>
      <Photo src="/photos/landing/plane-canopy.jpg" sizes="(min-width: 1024px) 15vw, 30vw" className="right-0 top-0 -z-10 hidden h-[48%] w-[30%] sm:block" />
      <h2 className={cn(s.display, "px-5 text-[2.4rem] sm:pr-[34%] md:pl-10 md:text-5xl xl:max-[1399px]:text-[2.6rem]")}>ფოტო-კონტროლი</h2>
      <ul className="mt-12 space-y-3 pl-5 pr-5 sm:pr-[34%] md:pl-10">
        {facts.map(([I, t], i) => (
          <li key={t} className={cn(s.glass, "flex items-center gap-4 p-4")} style={{ marginLeft: `${i * 1.5}rem` }}>
            <span className={s.dot}><I className="size-5 text-[var(--lp-leaf)]" /></span>
            <span className="font-medium">{t}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

