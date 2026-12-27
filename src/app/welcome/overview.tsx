import { cn } from "@/lib/utils";
import { STATUS } from "./status";
import s from "./welcome.module.css";

/* The three roles, and the demo data's tree health split (npm run seed: 120 plants), on the linden-leaf slide's glass. */

export function Overview() {
  return (
    <div className="mx-auto max-w-[62rem]">
    <h2 className={cn(s.display, "mb-12 max-w-[14ch] text-[2.6rem] sm:text-5xl md:mb-16 lg:text-[4.5rem]")}>ყველა ხედავს თავისას</h2>
    <ul className="grid gap-3 md:grid-cols-3">
      {[
        ["თანამშრომელი", "ტელეფონით მინდორში", "ხედავს საკუთარ დავალებებს, სკანირებს QR-ს, ასრულებს სამუშაოს ფოტოთი და აცნობებს პრობლემას."],
        ["მენეჯერი", "საკუთარ ტერიტორიებზე", "ანაწილებს სამუშაოს თავის თანამშრომლებზე, ადასტურებს შესრულებას და პრობლემას დავალებად აქცევს."],
        ["ადმინისტრატორი", "მთელ ქალაქზე", "მართავს ტერიტორიებს, სახეობების კატალოგს, მომხმარებლებს და მოსაწვევებს."],
      ].map(([r, w, d]) => (
        <li key={r} className={cn(s.glass, "flex min-h-[17rem] flex-col justify-between p-6")}>
          <div>
            <p className="text-3xl font-light">{r}</p>
            <span className={cn(s.chip, s.chipLeaf, "mt-3")}>{w}</span>
          </div>
          <p className="mt-8 leading-relaxed text-[var(--lp-ink-soft)]">{d}</p>
        </li>
      ))}
    </ul>
    <div className="mt-3 grid gap-3">
      <div className={cn(s.glass, "p-6")}>
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-medium">ხეების მდგომარეობა</p>
          <p className="text-sm text-[var(--lp-ink-soft)]">8 ტერიტორია</p>
        </div>
        <p className="mt-2 text-4xl font-light tabular-nums tracking-tight">120 <span className="text-base text-[var(--lp-ink-soft)]">აღრიცხული ხე</span></p>
        <ul className="mt-4 space-y-3 text-sm">
          {([["healthy", 82], ["newly_planted", 20], ["damaged", 9], ["dried_out", 9]] as const).map(([k, v]) => (
            <li key={k}>
              <div className="flex justify-between gap-2"><span>{STATUS[k].label}</span><span className="tabular-nums text-[var(--lp-ink-soft)]">{v}</span></div>
              <div className="mt-1.5 h-1 rounded-full bg-white/15"><div className="h-full rounded-full" style={{ width: `${(v / 120) * 100}%`, background: STATUS[k].color }} /></div>
            </li>
          ))}
        </ul>
      </div>
    </div>
    </div>
  );
}
