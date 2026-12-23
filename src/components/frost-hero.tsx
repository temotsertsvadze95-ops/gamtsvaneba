import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

// dark rounded-square corner buttons, rail icons, and the frames for photos inside the frosted pane
export const SQUIRCLE = "flex size-14 shrink-0 items-center justify-center rounded-[1.35rem] bg-black/75 text-white shadow-[0_10px_24px_-12px_oklch(0.1_0.02_90/0.8)] transition-colors hover:bg-black/90 md:size-16 md:rounded-[1.5rem] [&_svg]:size-6 md:[&_svg]:size-7";
export const RAIL = "flex size-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/20 aria-pressed:bg-white/30";
export const FRAME = "warm-photo overflow-hidden rounded-[1.5rem] border border-white/55";

/**
 * A page opening on its own ground: a warm, sunlit photograph whose upper part sits under a frosted
 * olive pane (title, a short text, a light pull line, two framed photos, a slim action rail). Dark
 * rounded-square buttons hold the corners; the lower part of the photograph stays sharp.
 */
export function FrostHero({ ground, groundClassName, back, corner, title, children, side, credit, frames, rail, topRight, bottomRight }: {
  ground: string; groundClassName?: string; back?: string; corner?: React.ReactNode;
  title: React.ReactNode; children?: React.ReactNode; side?: React.ReactNode; credit?: React.ReactNode;
  frames: [React.ReactNode, React.ReactNode]; rail: React.ReactNode; // a null first frame lets the second span the row
  topRight?: React.ReactNode; bottomRight?: React.ReactNode;
}) {
  return (
    <section className="relative -mx-4 mb-6 overflow-hidden text-white md:mx-0 md:rounded-[2.25rem]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ground} alt="" aria-hidden className={cn("warm-photo absolute inset-0 size-full object-cover", groundClassName)} />
      <div className="relative rounded-b-[2.75rem] border-b border-white/40 bg-[oklch(0.3_0.04_110/0.5)] px-4 pt-3 pb-5 shadow-[inset_0_1px_0_oklch(1_0_0/0.18)] backdrop-blur-2xl backdrop-saturate-[0.8] md:px-8 md:pt-4 md:pb-8">
        <div className="flex items-center gap-3">
          {back ? <Link href={back} aria-label="უკან" className={SQUIRCLE}><ArrowLeft /></Link> : null}
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white/90">{corner}</span>
          {topRight}
        </div>

        <div className="mt-6 grid gap-6 md:mt-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-12">
          <div className="min-w-0">
            <h1 className="text-[2.5rem] leading-[1.02] font-semibold tracking-tight md:text-5xl 2xl:text-6xl">{title}</h1>
            {children}
          </div>
          {/* a light pull line, and the photo credit set small beneath it */}
          {(side || credit) && (
            <div className="flex flex-col justify-between gap-5 lg:items-end lg:text-right">
              {side}
              {credit && <p className="text-[11px] leading-snug text-white/75">{credit}</p>}
            </div>
          )}
        </div>

        <div className="mt-7 flex gap-2.5 md:mt-9 md:gap-3">
          <div className="grid h-36 min-w-0 flex-1 grid-cols-[2fr_4fr] gap-2.5 md:h-52 md:gap-3">{frames}</div>
          <nav aria-label="მოქმედებები" className="flex w-12 shrink-0 flex-col items-center justify-center gap-1 rounded-full border border-white/30 bg-white/20 py-2 backdrop-blur-md">{rail}</nav>
        </div>
      </div>
      {/* the sharp lower part of the photograph, with the last corner button */}
      <div className="relative flex h-20 items-end justify-end p-3 md:h-32 md:p-4">{bottomRight}</div>
    </section>
  );
}
