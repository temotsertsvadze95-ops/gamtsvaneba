"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { HEALTH_STATUSES, type HealthStatus } from "@/lib/constants";
import { ArrowDown, ArrowRight, CalendarClock, Check, ClipboardCheck, QrCode, RotateCcw, Send, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Photo } from "./photo";
import { Care, STATUS } from "./status";
import s from "./welcome.module.css";

const STEPS = [
  { icon: QrCode, title: "სკანირება", actor: "თანამშრომელი", text: "თანამშრომელი ასკანერებს ხის QR ბირკას ტელეფონის კამერით და ხის ბარათი მყისიერად იხსნება. ბირკა თუ დაზიანდა, ხე ID-ით იძებნება." },
  { icon: ClipboardCheck, title: "შემოწმება", actor: "თანამშრომელი", text: "თანამშრომელი აფიქსირებს ხის მდგომარეობას; სისტემა ინახავს ჯანმრთელობის ისტორიას და მორწყვის გრაფიკს." },
  { icon: Send, title: "დავალება", actor: "მენეჯერი", text: "ერთი შეხებით იქმნება დავალება და მიდის იმ ტერიტორიის თანამშრომელთან; შესრულება დასტურდება ფოტოთი." },
] as const;

// the earlier white-slide copy: one outcome title per step under a pill switch
const PILL_STEPS = [
  { title: "ხის QR ბირკის სკანირება", text: "თანამშრომელი ასკანერებს ხის QR ბირკას ტელეფონის კამერით — ხის ბარათი მყისიერად იხსნება. ბირკა თუ დაზიანდა, ხე ID-ით იძებნება." },
  { title: "მდგომარეობის შეფასება და მოვლის გრაფიკი", text: "თანამშრომელი აფიქსირებს ხის მდგომარეობას; სისტემა ინახავს ჯანმრთელობის ისტორიას და მორწყვის გრაფიკს." },
  { title: "თანამშრომლისთვის დავალების გაგზავნა და ფოტო-კონტროლი", text: "დავალება იგზავნება თანამშრომელთან, შესრულება კი დასტურდება „მანამდე / შემდეგ“ ფოტოებით." },
] as const;

export function Workflow({ pills = false }: { pills?: boolean }) {
  const [step, setStep] = useState(0);
  const uid = useId(); // two workflows on one page: keep tab/panel ids unique
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const panel = useRef<HTMLDivElement>(null);

  // in-phone buttons remount the screen; keep keyboard focus on the panel instead of losing it to <body>
  function go(n: number) {
    setStep(n);
    panel.current?.focus({ preventScroll: true });
  }

  // tablist keyboard pattern: arrows move between steps
  function onKey(e: KeyboardEvent) {
    const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (step + d + 3) % 3;
    setStep(n);
    tabs.current[n]?.focus();
  }

  return (
    <div className={cn("grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,17rem)] md:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] lg:gap-20", pills ? "items-start gap-10" : "items-center")}>
      {pills ? (
        <div className="min-w-0">
          {/* segmented pill switch; arrows move between steps */}
          <div role="tablist" aria-label="სამუშაო პროცესი" onKeyDown={onKey} className={s.seg}>
            {STEPS.map((t, i) => (
              <button
                key={t.title}
                ref={(el) => { tabs.current[i] = el; }}
                type="button"
                role="tab"
                id={`${uid}-tab-${i}`}
                aria-selected={i === step}
                aria-controls={`${uid}-phone`}
                tabIndex={i === step ? 0 : -1}
                onClick={() => setStep(i)}
              >
                {t.title}
              </button>
            ))}
          </div>
          <div key={step} className={cn("mt-10 grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 md:mt-14", s.fade)}>
            <span className={cn(s.stepNum, "pt-1 text-[var(--lp-leaf)]")}>0{step + 1}</span>
            <div>
              <h3 className="flex items-start gap-3 text-2xl font-bold leading-tight tracking-tight md:text-3xl">{PILL_STEPS[step].title}</h3>
              <p className="mt-4 max-w-[48ch] leading-relaxed text-[var(--lp-ink-soft)]">{PILL_STEPS[step].text}</p>
            </div>
          </div>
        </div>
      ) : (
      <div className="min-w-0">
        {/* step cards; below md a compact three-up switcher right above the phone */}
        <div role="tablist" aria-label="სამუშაო პროცესი" onKeyDown={onKey} className="grid grid-cols-3 gap-2 md:grid-cols-1 md:gap-3">
          {STEPS.map((t, i) => {
            const on = i === step;
            return (
              <button
                key={t.title}
                ref={(el) => { tabs.current[i] = el; }}
                type="button"
                role="tab"
                id={`${uid}-tab-${i}`}
                aria-selected={on}
                aria-controls={`${uid}-phone`}
                tabIndex={on ? 0 : -1}
                onClick={() => setStep(i)}
                className={cn(
                  "group flex min-h-11 w-full flex-col items-center justify-center gap-1.5 rounded-2xl p-2.5 text-center transition-colors md:flex-row md:items-start md:justify-start md:gap-4 md:rounded-[1.75rem] md:p-6 md:text-left",
                  on ? s.glass : "border border-[var(--lp-rule)] hover:bg-white/5",
                )}
              >
                <span className={cn(s.dot, "hidden md:flex", on && "border-transparent bg-[var(--lp-leaf)] text-[oklch(0.22_0.04_150)]")}><t.icon className="size-5" /></span>
                <span className="min-w-0 flex-1 md:pt-1.5">
                  <span className="flex items-baseline justify-center gap-3 md:justify-between">
                    <span className={cn("text-sm font-semibold md:text-xl", on ? "text-[var(--lp-ink)]" : "text-[var(--lp-ink-soft)] group-hover:text-[var(--lp-ink)]")}>{t.title}</span>
                    <span className="hidden whitespace-nowrap text-sm tabular-nums text-[var(--lp-ink-soft)] md:inline">{i + 1} / 3</span>
                  </span>
                  {on && (
                    <span className={cn("hidden md:block", s.fade)}>
                      <span className="mt-1 block text-xs font-semibold text-[var(--lp-leaf)]">{t.actor}</span>
                      <span className="mt-2 block max-w-[52ch] leading-relaxed text-[var(--lp-ink-soft)]">{t.text}</span>
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <p key={step} className={cn("mt-4 text-sm leading-relaxed text-[var(--lp-ink-soft)] md:hidden", s.fade)}>
          <span className="font-semibold text-[var(--lp-leaf)]">{STEPS[step].actor}.</span> {STEPS[step].text}
        </p>
      </div>
      )}
      <div ref={panel} tabIndex={-1} id={`${uid}-phone`} role="tabpanel" aria-labelledby={`${uid}-tab-${step}`} className="mx-auto w-full max-w-[19rem] rounded-[2.8rem]">
        <div className={s.phone}>
          <div className={s.screen}>
            <div className={s.notch} />
            <div key={step} className={cn("absolute inset-0 isolate", s.fade)}>
              {step === 0 && <Scan onNext={() => go(1)} />}
              {step === 1 && <Diagnosis onNext={() => go(2)} />}
              {step === 2 && <Dispatch onRestart={() => go(0)} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Backdrop() {
  return <Photo src="/photos/landing/blur-green.jpg" sizes="19rem" className="inset-0 -z-10" imgClassName="brightness-[0.5]" />;
}

function Next({ children, onClick }: { children: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-11 w-full items-center justify-between rounded-full bg-[var(--lp-ink)] py-1.5 pl-4 pr-1.5 text-sm font-semibold text-[oklch(0.22_0.04_150)]">
      {children}<span className={cn(s.knob, "size-8")}><ArrowRight className="size-4" /></span>
    </button>
  );
}

function Chips({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((c) => <span key={c} className={cn(s.chip, "text-[11px]")}>{c}</span>)}
    </div>
  );
}

function Scan({ onNext }: { onNext: () => void }) {
  return (
    <div className="relative h-full">
      <Photo src="/photos/landing/lone-tree.jpg" sizes="19rem" className="inset-0 -z-10" imgClassName="object-[50%_62%]" />
      <div className="absolute inset-0 -z-10 bg-[oklch(0.18_0.04_150/0.3)]" />
      <p className="absolute inset-x-0 top-[15%] text-center text-sm font-medium">მიუშვირე კამერა ხის QR ბირკას</p>
      <div className="absolute inset-x-[18%] top-[26%] aspect-square">
        <div className={s.finder} />
        <div className={s.scanLine} />
      </div>
      <div className={cn("absolute inset-x-2.5 bottom-2.5 space-y-2 rounded-[1.9rem] p-3", s.glass)}>
        <Chips items={["QR კოდი წაკითხულია", "ბირკის გარეშე: ძებნა ID-ით"]} />
        <Next onClick={onNext}>ცაცხვი · QR T-00482</Next>
      </div>
    </div>
  );
}

function Diagnosis({ onNext }: { onNext: () => void }) {
  const [health, setHealth] = useState<HealthStatus>("healthy");
  return (
    <div className="relative flex h-full flex-col px-4 pb-3 pt-12">
      <Backdrop />
      <p className="text-xs text-[var(--lp-ink-soft)] tabular-nums">T-00482 · ვაკის პარკი</p>
      <p className="mt-1 text-2xl font-light">წვრილფოთოლა ცაცხვი</p>
      <p className="text-sm italic text-[var(--lp-ink-soft)]">Tilia cordata</p>
      <p className="mt-4 text-xs font-semibold text-[var(--lp-ink-soft)]">რა მდგომარეობაშია ხე?</p>
      <div className="mt-2 grid grid-cols-2 gap-1.5" role="group" aria-label="ხის მდგომარეობა">
        {HEALTH_STATUSES.map((h) => (
          <button key={h} type="button" aria-pressed={health === h} onClick={() => setHealth(h)} className={cn("flex min-h-11 items-center gap-1.5 rounded-2xl px-2.5 text-left text-xs font-semibold leading-tight transition-colors", health === h ? "bg-white text-[oklch(0.2_0.008_300)]" : "bg-white/10 hover:bg-white/15")}>
            <i className="size-2 shrink-0 rounded-full ring-1 ring-white/60" style={{ background: STATUS[h].color }} />{STATUS[h].label}
          </button>
        ))}
      </div>
      <ul className="mt-3 space-y-2 text-sm">
        <li className={cn("p-2.5", s.glassSoft)}><Care className="text-sm text-[var(--lp-ink)]">მორწყვა: 18 ლ / 48 სთ-ში</Care></li>
        <li className={cn("flex items-center gap-1.5 p-2.5", s.glassSoft)}><Check className="size-3.5 shrink-0 text-[var(--lp-leaf)]" /><span>ბოლო შემოწმება: 12 დღის წინ</span></li>
      </ul>
      <div className="mt-auto"><Next onClick={onNext}>დავალების შექმნა</Next></div>
    </div>
  );
}

const TASKS = ["მორწყვა", "შეწამვლა", "გასხვლა", "ჩანაცვლება"];

function Dispatch({ onRestart }: { onRestart: () => void }) {
  const [task, setTask] = useState("მორწყვა");
  const [sent, setSent] = useState(false);
  return (
    <div className="relative flex h-full flex-col px-4 pb-3 pt-12">
      <Backdrop />
      <p className="text-xs text-[var(--lp-ink-soft)] tabular-nums">მენეჯერი · დავალება #TK-214 · T-00482</p>
      <p className="mt-1 text-2xl font-light">რა უნდა გაკეთდეს?</p>
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        {TASKS.map((t) => (
          <button key={t} type="button" onClick={() => { setTask(t); setSent(false); }} aria-pressed={task === t} className={cn("min-h-11 rounded-2xl font-medium transition-colors", task === t ? "bg-[var(--lp-leaf)] text-[oklch(0.22_0.04_150)]" : "bg-white/10 hover:bg-white/15")}>{t}</button>
        ))}
      </div>
      <div className={cn("mt-3 flex items-center gap-3 p-2.5", s.glassSoft)}>
        <CalendarClock className="size-5 shrink-0 text-[var(--lp-amber)]" />
        <span className="text-sm"><span className="block font-medium">ვადა: 24 საათი</span><span className="block text-xs text-[var(--lp-ink-soft)]">მანამდე / შემდეგ ფოტო</span></span>
      </div>
      <div className={cn("mt-2 flex items-center gap-3 p-2.5", s.glassSoft)}>
        <span className="flex size-9 items-center justify-center rounded-full bg-white/20 text-xs font-bold">ლმ</span>
        <span className="text-sm"><span className="block font-medium">ლევან მაისურაძე · ვაკის პარკი</span><span className="block text-xs tabular-nums text-[var(--lp-ink-soft)]">დღეს {sent ? 4 : 3} დავალება</span></span>
      </div>
      <div className="mt-auto">
        {sent ? (
          <div className={cn("space-y-2", s.fade)}>
            <p role="status" className="flex items-center justify-center gap-2 text-sm font-semibold"><ShieldCheck className="size-4 text-[var(--lp-leaf)]" />დავალება #TK-214 გაგზავნილია</p>
            <div className="flex gap-2">
              <a href="#platform" className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--lp-ink)] text-sm font-semibold text-[oklch(0.22_0.04_150)]">ნახე დაშბორდში <ArrowDown className="size-4" /></a>
              <button type="button" onClick={onRestart} aria-label="თავიდან დაწყება" className="flex size-11 items-center justify-center rounded-full bg-white/15"><RotateCcw className="size-4" /></button>
            </div>
          </div>
        ) : (
          <Next onClick={() => setSent(true)}>{`${task} · გაგზავნა`}</Next>
        )}
      </div>
    </div>
  );
}
