import { cn } from "@/lib/utils";
import type { HealthStatus, PlantKind } from "@/lib/constants";

/**
 * Authored flat illustrations of the plant kinds the crew looks after.
 * Pure SVG, deterministic (same seed = same drawing), no network or images.
 */
const G = { d: "#2f5d34", m: "#4f8a3c", l: "#7fb447", h: "#c8e05a", t: "#6b4a2f", td: "#4e3421" };

function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function leaf(x: number, y: number, len: number, w: number, rot: number, fill: string, rib = true) {
  const r = (n: number) => n.toFixed(1);
  return (
    `<g transform="translate(${r(x)} ${r(y)}) rotate(${r(rot)})"><path d="M0 0C${r(len * 0.3)} ${r(-w)} ${r(len * 0.75)} ${r(-w)} ${r(len)} 0C${r(len * 0.75)} ${r(w)} ${r(len * 0.3)} ${r(w)} 0 0Z" fill="${fill}"/>` +
    (rib ? `<path d="M2 0L${r(len * 0.88)} 0" stroke="rgba(0,0,0,.18)" stroke-width="1.2" stroke-linecap="round"/>` : "") +
    `</g>`
  );
}

function foliage(cx: number, cy: number, rx: number, ry: number, n: number, seed: number, light = false) {
  const r = rng(seed);
  const tones = light ? [G.m, G.l, G.l, G.h, G.l] : [G.d, G.d, G.m, G.m, G.l];
  let out = "";
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r());
      const k = 1 - layer * 0.15;
      const x = cx + Math.cos(a) * rx * d * k;
      const y = cy + Math.sin(a) * ry * d * k - layer * 6;
      out += leaf(x, y, 16 + r() * 10, 6 + r() * 3, (a * 180) / Math.PI + r() * 40 - 20, tones[Math.min(4, layer * 2 + Math.floor(r() * 2))], false);
    }
  }
  return out;
}

const shadow = (rx: number) => `<ellipse cx="100" cy="228" rx="${rx}" ry="7" fill="rgba(0,0,0,.16)"/>`;

const draw: Record<PlantKind | "sprig", (seed: number) => string> = {
  tree: (seed) =>
    shadow(54) +
    `<path d="M93 228C95 200 94 170 90 140L84 118M96 165C108 150 118 140 128 128M94 150C86 140 76 132 66 124" stroke="${G.t}" stroke-width="7" stroke-linecap="round" fill="none"/>` +
    `<path d="M88 228C92 196 92 172 92 150L104 150C104 176 106 200 112 228Z" fill="${G.t}"/>` +
    `<path d="M100 228C102 200 102 176 103 152" stroke="${G.td}" stroke-width="2" fill="none" opacity=".6"/>` +
    `<ellipse cx="100" cy="92" rx="72" ry="66" fill="${G.m}"/><ellipse cx="62" cy="112" rx="38" ry="32" fill="${G.m}"/><ellipse cx="140" cy="108" rx="36" ry="30" fill="${G.d}"/>` +
    foliage(100, 92, 70, 60, 34, seed) +
    foliage(78, 70, 30, 24, 8, seed + 3, true),
  shrub: (seed) =>
    shadow(78) +
    `<path d="M24 228C24 160 60 128 100 128C140 128 176 160 176 228Z" fill="${G.d}"/>` +
    foliage(100, 178, 72, 46, 40, seed) +
    foliage(82, 158, 34, 20, 10, seed + 9, true),
  flower: (seed) => {
    const r = rng(seed);
    let s = shadow(80);
    for (let i = 0; i < 14; i++) s += leaf(30 + r() * 140, 226, 34 + r() * 20, 7, -70 - r() * 40, r() > 0.5 ? G.m : G.d);
    const cols = ["#f4a7b9", "#fff3c4", "#e86a92", "#ffffff", "#f6c445"];
    for (let i = 0; i < 9; i++) {
      const x = 34 + r() * 132;
      const y = 140 + r() * 60;
      s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}C${(x - 4).toFixed(1)} ${(y + 30).toFixed(1)} ${(x + 3).toFixed(1)} ${(y + 60).toFixed(1)} ${x.toFixed(1)} 226" stroke="${G.m}" stroke-width="2.5" fill="none"/>`;
      for (let p = 0; p < 5; p++) s += `<ellipse cx="${x.toFixed(1)}" cy="${(y - 8).toFixed(1)}" rx="5" ry="9" fill="${cols[i % cols.length]}" transform="rotate(${p * 72} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#f2b705"/>`;
    }
    return s;
  },
  grass: (seed) => {
    const r = rng(seed);
    let s = shadow(84);
    for (let i = 0; i < 46; i++) {
      const x = 20 + r() * 160;
      const h = 50 + r() * 90;
      const b = (r() - 0.5) * 50;
      s += `<path d="M${(x - 3).toFixed(1)} 228Q${(x + b * 0.4).toFixed(1)} ${(228 - h * 0.6).toFixed(1)} ${(x + b).toFixed(1)} ${(228 - h).toFixed(1)}Q${(x + b * 0.3 + 2).toFixed(1)} ${(228 - h * 0.55).toFixed(1)} ${(x + 4).toFixed(1)} 228Z" fill="${[G.d, G.m, G.l, G.m][i % 4]}"/>`;
    }
    return s;
  },
  other: (seed) => draw.sprig(seed),
  sprig: () => {
    let s = `<path d="M100 236C96 190 108 140 96 92C90 66 96 40 108 18" stroke="${G.m}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    const pts: [number, number, number, number][] = [[98, 200, -150, 1], [100, 176, -30, 1], [102, 150, -155, 0.95], [100, 126, -25, 0.9], [96, 102, -150, 0.85], [95, 80, -30, 0.8], [98, 58, -140, 0.7], [103, 38, -40, 0.6]];
    pts.forEach(([x, y, a, k], i) => (s += leaf(x, y, 64 * k, 18 * k, a, i % 2 ? G.l : G.m)));
    return s + leaf(108, 20, 30, 10, -70, G.h);
  },
};

const cache = new Map<string, string>();

export function PlantArt({ kind = "tree", seed = 7, className }: { kind?: PlantKind | "sprig"; seed?: number; className?: string }) {
  const key = `${kind}:${seed}`;
  let html = cache.get(key);
  if (!html) cache.set(key, (html = (draw[kind] ?? draw.tree)(seed)));
  return <svg viewBox="0 0 200 240" aria-hidden className={cn("pointer-events-none select-none", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Stable small seed from an id string, so each plant keeps its own drawing. */
export const seedOf = (id: string) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) + 1;

const HEALTH_RING: Record<HealthStatus, string> = {
  healthy: "ring-lime",
  newly_planted: "ring-emerald-300",
  damaged: "ring-amber-400",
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
