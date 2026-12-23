import { cn } from "@/lib/utils";
import type { HealthStatus, PlantKind } from "@/lib/constants";

/** Stable small seed from an id string, so each plant keeps its own drawing. */
export const seedOf = (id: string) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) + 1;

const HEALTH_RING: Record<HealthStatus, string> = {
  healthy: "ring-lime",
  newly_planted: "ring-sky-300",
  damaged: "ring-orange-500",
  dried_out: "ring-red-500",
};

/** Round plant portrait whose ring carries the plant's health; dried-out plants lose their colour. */
export function PlantThumb({ kind, health, className }: { kind?: PlantKind; seed: number; health: HealthStatus; className?: string }) {
  return (
    <span className={cn("relative flex size-14 shrink-0 items-end justify-center overflow-hidden rounded-full bg-secondary ring-[3px] ring-offset-2 ring-offset-card", HEALTH_RING[health], className)}>
      {/* a real photo of this kind of plant, not a drawn portrait; the ring carries its health */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={kind === "tree" ? "/photos/tree.jpg" : kind === "grass" ? "/photos/leaves-dark.jpg" : "/photos/sprout.jpg"} alt="" loading="lazy" className={cn("size-full object-cover", kind === "tree" ? "object-[50%_30%]" : "object-[60%_60%]", health === "dried_out" && "grayscale-[0.6] sepia-[0.6]")} />
    </span>
  );
}
