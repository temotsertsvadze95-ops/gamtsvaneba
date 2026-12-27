import "@fontsource/noto-sans-georgian/300.css";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, MapPin, Smartphone, UserCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import { DemoButton } from "./welcome/demo-button";
import { Badge, Care } from "./welcome/status";
import { Photo } from "./welcome/photo";
import { Dashboard, Proof } from "./welcome/platform";
import { OldBottom } from "./welcome/old/bottom";
import { Workflow } from "./welcome/workflow";
import { Overview } from "./welcome/overview";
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
const NAV: [string, string][] = [["#workflow", "როგორ მუშაობს"], ["#platform", "პლატფორმა"], ["#features", "შესაძლებლობები"]];
const knob = <span className={s.knob}><ArrowRight className="size-4" /></span>;

/* faint slide number, bottom-right like a deck page number */
function Num({ n, className }: { n: string; className?: string }) {
  return <span aria-hidden className={cn(s.num, "bottom-3 right-4 md:bottom-5 md:right-7", className)}>{n}</span>;
}

export default function WelcomePage() {
  return (
    <div className={s.page}>
      <header className="fixed inset-x-0 top-4 z-30 px-4">
        <div className={cn(s.navGlass, s.dark, "mx-auto flex h-14 max-w-[64rem] items-center justify-between gap-4 rounded-full py-2 pl-4 pr-2")}>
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
        <div className="grid gap-[inherit] lg:grid-cols-2">
          <ProofSlide />
          <ControlSlide />
        </div>
        <Steps />
      </main>
      <OldBottom />
      <MobileCta />

    </div>
  );
}

/* ---------- hero: dark foliage, ghost wordmark, the phone with a live scan badge ---------- */
function Hero() {
  return (
    <section id="top" className={cn(s.slide, s.scene, s.dark, "flex min-h-[100svh] items-center bg-[oklch(0.15_0.03_152)] pb-20 pt-32 md:pt-28")} style={{ "--veil": "linear-gradient(100deg, oklch(0.15 0.03 152 / 0.88) 20%, oklch(0.15 0.03 152 / 0.45) 70%, oklch(0.15 0.03 152 / 0.7))" } as CSSProperties}>
      <Photo src="/photos/landing/jungle.jpg" preload className="inset-0 -z-10" />
      <p aria-hidden className={cn(s.ghost, "pointer-events-none absolute inset-x-0 bottom-[4%] text-center text-[clamp(5rem,17vw,17rem)]")}>გამწვანება</p>

      <div className={cn(pad, "relative mx-auto grid w-full max-w-[80rem] items-center gap-16 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:gap-24")}>
        <div>
          <h1 className={cn(s.display, "max-w-[12ch] text-[2.8rem] sm:text-6xl md:text-[clamp(3.4rem,5.4vw,5.5rem)]")}>გამწვანების ჭკვიანი მართვა</h1>
          <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-[var(--lp-ink-soft)]">ხის QR სკანირება, მოვლის გრაფიკი და თანამშრომლების დავალებები ფოტო-დადასტურებით, ერთ პლატფორმაზე.</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <DemoButton role="manager" className={cn(s.btn, s.btnWhite)}>პლატფორმის ნახვა {knob}</DemoButton>
            <DemoButton role="employee" className={cn(s.btn, s.btnGlass, "gap-2")}><Smartphone className="size-4" />მობილური დემო</DemoButton>
          </div>
          <p className="mt-4 text-sm text-[var(--lp-ink-soft)]">ერთი დაჭერით, რეგისტრაციის გარეშე · დემო მონაცემები</p>
        </div>
        <HeroPhone />
      </div>
      <Num n="01" className="hidden md:block" />
    </section>
  );
}

function HeroPhone() {
  return (
    <div className="relative mx-auto w-full max-w-[18rem] md:max-w-none">
      <div className={s.phone}>
        <div className={s.screen}>
          <div className={s.notch} />
          <Photo src="/photos/landing/sprout.jpg" alt="ნერგი სკანირებისას" sizes="20rem" className="inset-0 -z-10" imgClassName="object-[62%_50%]" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,oklch(0.2_0.04_150/0.35),transparent_35%,oklch(0.16_0.04_150/0.7)_75%)]" />
          <p className="absolute inset-x-0 top-12 text-center text-sm">სკანირება</p>
          <div className="absolute inset-x-[22%] top-[24%] aspect-square">
            <div className={s.finder} />
            <div className={s.scanLine} />
          </div>
          <div className={cn(s.glass, "absolute inset-x-2.5 bottom-2.5 rounded-[1.9rem] p-3.5")}>
            <p className="text-xs tabular-nums text-[var(--lp-ink-soft)]">ხის ბარათი · QR T-00482</p>
            <p className="mt-1 text-xl font-light">წვრილფოთოლა ცაცხვი</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge status="healthy" />
              <span className={s.chip} style={{ color: "var(--lp-water)" }}><i className="size-2 rounded-full bg-current" />საჭიროებს მორწყვას</span>
            </div>
          </div>
        </div>
      </div>

      {/* live scan badge floating off the phone's edge */}
      <div className={cn(s.glass, "absolute -left-6 top-[30%] flex w-[15.5rem] items-center gap-3 rounded-[1.4rem] p-3 md:-left-24 lg:-left-32")}>
        <span className="relative flex size-3 shrink-0">
          <span className={cn("absolute inset-0 rounded-full bg-[var(--lp-leaf)]", s.ping)} />
          <span className="relative size-3 rounded-full bg-[var(--lp-leaf)]" />
        </span>
        <span className="min-w-0 text-sm">
          <span className="block font-medium tabular-nums">T-00482 · Tilia cordata</span>
          <Care className="mt-0.5">მორწყვა 48 სთ-ში</Care>
        </span>
      </div>
    </div>
  );
}

/* ---------- statuses, roles and the two dashboard cards: frosted glass over a close-up of linden leaves ---------- */
function Steps() {
  return (
    <section id="features" className={cn(s.slide, s.scene, s.dark, "scroll-mt-24 py-16 md:py-24")} style={{ "--veil": "linear-gradient(180deg, oklch(0.2 0.04 145 / 0.72), oklch(0.2 0.04 145 / 0.5) 45%, oklch(0.2 0.04 145 / 0.7))" } as CSSProperties}>
      <Photo src="/photos/landing/linden-leaves.jpg" className="inset-0 -z-10" />
      <div className={pad}>
        <Overview />
      </div>
      <Num n="06" className="hidden md:block" />
    </section>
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
        <div className="mb-10 grid gap-6 md:mb-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end">
          <h2 className={cn(s.display, "max-w-[16ch] text-[2.2rem] sm:text-5xl lg:text-[4.5rem]")}>ერთი სკანირებიდან დადასტურებულ სამუშაომდე</h2>
          <p className="leading-relaxed text-[var(--lp-ink-soft)]">აირჩიეთ ნაბიჯი და ნახეთ, როგორ მუშაობენ საველე თანამშრომლები და მენეჯერები ერთიან სისტემაში.</p>
        </div>
        <Workflow pills />
      </div>
      <Num n="02" />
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
          <h2 className={cn(s.display, "max-w-[14ch] text-[2.6rem] sm:text-5xl lg:text-[4.5rem]")}>ვებ-დაშბორდი და მობილური აპი</h2>
          <p className="leading-relaxed">დააჭირეთ პარკის ზონებს რუკაზე სტატუსის სანახავად და გამოსცადეთ „მანამდე / შემდეგ“ ფოტო-კონტროლის სლაიდერი.</p>
        </div>
        <Dashboard />
      </div>
      <Num n="03" className="hidden md:block" />
    </section>
  );
}

/* ---------- before / after: the plum slide ---------- */
function ProofSlide() {
  return (
    <section className={cn(s.slide, s.verdant, s.dark, "grid items-center gap-10 px-5 py-14 sm:grid-cols-[minmax(0,1fr)_17.5rem] md:px-10 md:py-16")}>
      <div>
        <h2 className={cn(s.display, "text-[2.4rem] md:text-5xl")}>მანამდე / შემდეგ შედარება</h2>
        <p className="mt-5 max-w-[40ch] leading-relaxed text-[var(--lp-ink-soft)]">სამუშაოს დასრულების შემდეგ თანამშრომელი ტვირთავს ფოტო-დადასტურებას. გაასრიალეთ შესადარებლად.</p>
      </div>
      <Proof />
      <Num n="04" />
    </section>
  );
}

/* ---------- what the photo proves: a deck list slide with a plane-tree canopy strip ---------- */
function ControlSlide() {
  const facts = [[Clock, "ფოტოს თან ინახება ატვირთვის დრო და ავტორი"], [MapPin, "ხეს QR ბირკით პოულობთ, ფოტო დავალებას ებმება"], [UserCheck, "მენეჯერი ხედავს ყველა ანგარიშს ერთ რიგში"]] as const;
  return (
    <section className={cn(s.slide, "flex flex-col py-14 md:py-16")}>
      <Photo src="/photos/landing/plane-canopy.jpg" sizes="(min-width: 1024px) 15vw, 30vw" className="right-0 top-0 -z-10 hidden h-[48%] w-[30%] sm:block" />
      <h2 className={cn(s.display, "px-5 text-[2.6rem] sm:pr-[34%] md:pl-10 md:text-[4rem]")}>ფოტო-კონტროლი</h2>
      <ul className="mt-12 space-y-3 pl-5 pr-5 sm:pr-[34%] md:pl-10">
        {facts.map(([I, t], i) => (
          <li key={t} className={cn(s.glass, "flex items-center gap-4 p-4")} style={{ marginLeft: `${i * 1.5}rem` }}>
            <span className={s.dot}><I className="size-5 text-[var(--lp-leaf)]" /></span>
            <span className="font-medium">{t}</span>
          </li>
        ))}
      </ul>
      <Num n="05" />
    </section>
  );
}

