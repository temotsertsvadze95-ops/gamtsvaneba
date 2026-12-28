/** Aerial park view for the dashboard mock, with clickable zone pills (demo data). x and y are percentages of the photo. */
import Image from "next/image";
import { cn } from "@/lib/utils";

export type Pin = { x: number; y: number; id: string; label: string; color: string };

export function ParkMap({ pins, selected, onSelect }: { pins: Pin[]; selected?: string; onSelect?: (id: string) => void }) {
  return (
    <div role="group" aria-label="ვაკის პარკის რუკა ზონების ნიშნულებით" className="relative aspect-[16/10] overflow-hidden rounded-[1.1rem]">
      <Image src="/photos/landing/aerial-park.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      {pins.map((p) => {
        const on = p.id === selected;
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={on}
            aria-label={`${p.id}, ${p.label}`}
            onClick={() => onSelect?.(p.id)}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            className={cn(
              "absolute flex min-h-11 -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold shadow-[0_10px_24px_-10px_oklch(0.1_0.02_140/0.7)] transition-colors",
              on ? "bg-white text-[oklch(0.2_0.008_300)]" : "border border-white/40 bg-[oklch(0.35_0.05_140/0.45)] text-white backdrop-blur-md hover:bg-[oklch(0.35_0.05_140/0.65)]",
            )}
          >
            <i className="size-2.5 rounded-full ring-2 ring-white/70" style={{ background: p.color }} />
            {p.id}
          </button>
        );
      })}
    </div>
  );
}
