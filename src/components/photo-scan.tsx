"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

/** Real plant photography; the QR scanner adds a sweeping scan line over it (`beam`). */

type Photo = { src: string; w: number; h: number };

export const PHOTOS = {
  sprout: { src: "/photos/sprout.jpg", w: 1600, h: 2000 },
  tree: { src: "/photos/tree.jpg", w: 1600, h: 2400 },
  park: { src: "/photos/park.jpg", w: 1600, h: 1067 },
  leaves: { src: "/photos/leaves-dark.jpg", w: 1600, h: 1067 },
  ivy: { src: "/photos/leaves-ivy.jpg", w: 1600, h: 2400 },
  veins: { src: "/photos/leaf-veins.jpg", w: 1600, h: 2546 },
  glossy: { src: "/photos/leaves-glossy.jpg", w: 1600, h: 1067 },
} satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof PHOTOS;

const f = (n: number) => n.toFixed(1);
/** The horizontal scan line that sweeps down the photo (animated only under .ps-beam). */
function beamSvg(id: string, { w, h }: Photo) {
  const u = Math.min(w, h) / 400;
  const lime = "#d4f26a";
  return `<defs><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lime}" stop-opacity="0"/><stop offset=".85" stop-color="${lime}" stop-opacity=".2"/><stop offset="1" stop-color="#f2ffd0" stop-opacity=".85"/></linearGradient></defs>` +
    `<g class="plant-scan-beam" style="--scan-h:${h}px"><rect x="0" y="${f(-40 * u)}" width="${w}" height="${f(40 * u)}" fill="url(#${id}b)"/><path d="M0 0H${w}" stroke="#f2ffd0" stroke-width="${f(1.2 * u)}"/></g>`;
}

/** A plant photograph cropped like CSS cover (`align`); children render above (headings, glass cards). */
export function PhotoScan({ photo, beam = false, align = "xMidYMid", className, artClassName, children }: {
  photo: PhotoKey; beam?: boolean; align?: `x${"Min" | "Mid" | "Max"}Y${"Min" | "Mid" | "Max"}`; className?: string; artClassName?: string; children?: React.ReactNode;
}) {
  const p: Photo = PHOTOS[photo];
  const id = "ph" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const box = useRef<HTMLDivElement>(null);
  const net = beam ? beamSvg(id, p) : "";
  // the beam only animates while the photo is on screen
  useEffect(() => {
    const el = box.current;
    if (!el || !beam) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-scan-off", !e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [beam]);
  return (
    <div ref={box} className={cn("relative overflow-hidden", className)}>
      <svg
        viewBox={`0 0 ${p.w} ${p.h}`}
        preserveAspectRatio={`${align} slice`}
        aria-hidden
        className={cn("pointer-events-none absolute inset-0 size-full", artClassName)}
        dangerouslySetInnerHTML={{ __html: `<image href="${p.src}" width="${p.w}" height="${p.h}"/>` + net }}
      />
      {children}
    </div>
  );
}
