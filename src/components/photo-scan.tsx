import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Real plant photography with a botanical analysis layer drawn directly over it.
 * Each photo carries its own nodes, placed on its actual leaves, trunks and crowns,
 * so the network follows the plant instead of floating over it like wallpaper.
 * Coordinates are fractions of the photo (0..1); the SVG uses the photo's own
 * aspect ratio with the same centred "cover" crop as the <img>, so they stay aligned.
 */

type Kind = "molecule" | "drop" | "spores" | "bug";
type Photo = {
  src: string;
  w: number;
  h: number;
  /** points on the plant */
  nodes: [number, number][];
  /** link nodes closer than this fraction of the photo width */
  reach: number;
  /** highlighted honeycomb cells, each holding one reading */
  cells: { at: [number, number]; kind: Kind }[];
  /** detected areas: glowing points with focus brackets */
  hits: { at: [number, number]; tone: "lime" | "amber" }[];
  /** centre of the faded honeycomb */
  focus: [number, number];
};

export const PHOTOS = {
  sprout: {
    src: "/photos/sprout.jpg", w: 1600, h: 2000, reach: 0.25, focus: [0.6, 0.66],
    nodes: [[0.975, 0.415], [0.65, 0.4], [0.56, 0.44], [0.74, 0.46], [0.99, 0.54], [0.78, 0.555], [0.55, 0.585], [0.625, 0.625],
      [0.43, 0.54], [0.26, 0.525], [0.075, 0.69], [0.15, 0.69], [0.28, 0.765], [0.61, 0.77], [0.69, 0.75], [0.81, 0.8],
      [0.975, 0.735], [0.375, 0.825], [0.14, 0.945], [0.56, 0.95]],
    cells: [{ at: [0.81, 0.6], kind: "drop" }, { at: [0.26, 0.6], kind: "molecule" }, { at: [0.7, 0.7], kind: "spores" }],
    hits: [{ at: [0.45, 0.625], tone: "amber" }, { at: [0.69, 0.75], tone: "lime" }],
  },
  tree: {
    src: "/photos/tree.jpg", w: 1600, h: 2400, reach: 0.22, focus: [0.53, 0.45],
    nodes: [[0.49, 0.3], [0.625, 0.317], [0.31, 0.36], [0.72, 0.367], [0.44, 0.41], [0.53, 0.44], [0.625, 0.48], [0.275, 0.53],
      [0.8, 0.52], [0.375, 0.56], [0.55, 0.56], [0.75, 0.6], [0.53, 0.655], [0.2, 0.66], [0.86, 0.67]],
    cells: [{ at: [0.36, 0.44], kind: "molecule" }, { at: [0.72, 0.43], kind: "drop" }, { at: [0.6, 0.56], kind: "spores" }],
    hits: [{ at: [0.55, 0.56], tone: "lime" }, { at: [0.8, 0.52], tone: "amber" }],
  },
  park: {
    src: "/photos/park.jpg", w: 1600, h: 1067, reach: 0.2, focus: [0.55, 0.5],
    nodes: [[0.106, 0.39], [0.19, 0.56], [0.39, 0.56], [0.5, 0.61], [0.63, 0.52], [0.83, 0.66], [0.59, 0.375], [0.55, 0.13],
      [0.875, 0.23], [0.27, 0.69], [0.4, 0.72], [0.69, 0.84], [0.125, 0.8], [0.94, 0.82], [0.33, 0.25], [0.74, 0.3]],
    cells: [{ at: [0.39, 0.4], kind: "drop" }, { at: [0.74, 0.46], kind: "molecule" }],
    hits: [{ at: [0.5, 0.61], tone: "lime" }, { at: [0.83, 0.66], tone: "amber" }],
  },
  leaves: {
    src: "/photos/leaves-dark.jpg", w: 1600, h: 1067, reach: 0.2, focus: [0.55, 0.5],
    nodes: [[0.12, 0.2], [0.3, 0.32], [0.22, 0.55], [0.42, 0.6], [0.55, 0.38], [0.68, 0.22], [0.66, 0.55], [0.82, 0.42],
      [0.9, 0.7], [0.74, 0.8], [0.5, 0.82], [0.3, 0.85], [0.08, 0.75], [0.95, 0.15]],
    cells: [{ at: [0.42, 0.46], kind: "molecule" }, { at: [0.76, 0.6], kind: "drop" }],
    hits: [{ at: [0.66, 0.55], tone: "lime" }],
  },
  ivy: {
    src: "/photos/leaves-ivy.jpg", w: 1600, h: 2400, reach: 0.24, focus: [0.5, 0.5],
    nodes: [[0.2, 0.18], [0.5, 0.14], [0.8, 0.22], [0.35, 0.32], [0.65, 0.36], [0.15, 0.45], [0.48, 0.5], [0.85, 0.5],
      [0.3, 0.64], [0.62, 0.66], [0.18, 0.8], [0.5, 0.82], [0.82, 0.78]],
    cells: [{ at: [0.48, 0.38], kind: "molecule" }, { at: [0.66, 0.54], kind: "drop" }],
    hits: [{ at: [0.48, 0.5], tone: "lime" }],
  },
  veins: {
    src: "/photos/leaf-veins.jpg", w: 1600, h: 2546, reach: 0.22, focus: [0.5, 0.45],
    nodes: [[0.5, 0.08], [0.5, 0.24], [0.5, 0.4], [0.5, 0.56], [0.5, 0.72], [0.5, 0.88], [0.18, 0.16], [0.82, 0.18],
      [0.2, 0.34], [0.8, 0.36], [0.17, 0.52], [0.84, 0.54], [0.2, 0.7], [0.8, 0.72]],
    cells: [{ at: [0.3, 0.28], kind: "spores" }, { at: [0.7, 0.46], kind: "bug" }, { at: [0.32, 0.62], kind: "drop" }],
    hits: [{ at: [0.62, 0.22], tone: "amber" }, { at: [0.5, 0.56], tone: "lime" }],
  },
} satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof PHOTOS;

const f = (n: number) => n.toFixed(1);
const hexPath = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 3) * k - Math.PI / 2;
    return `${k ? "L" : "M"}${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`;
  }).join("") + "Z";

// small white line glyphs drawn inside a highlighted cell, sized by u
function glyph(kind: Kind, x: number, y: number, u: number) {
  const s = (n: number) => f(n * u);
  if (kind === "drop") return `<path d="M${f(x)} ${f(y - 9 * u)}c${s(-5)} ${s(7)} ${s(-8)} ${s(10)} ${s(-8)} ${s(14)}a${s(8)} ${s(8)} 0 0 0 ${s(16)} 0c0 ${s(-4)} ${s(-3)} ${s(-7)} ${s(-8)} ${s(-14)}Z" fill="none" stroke="#fff" stroke-width="${s(1.3)}"/>`;
  if (kind === "spores") return [[-4, -3, 2.6], [4, -4, 1.8], [-1, 4, 2.2], [6, 4, 1.4], [-7, 4, 1.2]].map(([dx, dy, r]) => `<circle cx="${f(x + dx * u)}" cy="${f(y + dy * u)}" r="${s(r)}" fill="#fff"/>`).join("");
  if (kind === "bug") return `<ellipse cx="${f(x)}" cy="${f(y + u)}" rx="${s(4.5)}" ry="${s(6)}" fill="none" stroke="#fff" stroke-width="${s(1.3)}"/><path d="M${f(x - 4.5 * u)} ${f(y)}h${s(-4)}M${f(x + 4.5 * u)} ${f(y)}h${s(4)}M${f(x - 4 * u)} ${f(y + 4 * u)}l${s(-4)} ${s(3)}M${f(x + 4 * u)} ${f(y + 4 * u)}l${s(4)} ${s(3)}M${f(x - 2 * u)} ${f(y - 5 * u)}l${s(-2)} ${s(-3)}M${f(x + 2 * u)} ${f(y - 5 * u)}l${s(2)} ${s(-3)}" stroke="#fff" stroke-width="${s(1.2)}" stroke-linecap="round"/>`;
  let m = `<path d="${hexPath(x, y, 6 * u)}" fill="none" stroke="#fff" stroke-width="${s(1.1)}"/>`;
  [0, 2, 4].forEach((k) => {
    const a = (Math.PI / 3) * k - Math.PI / 2;
    m += `<path d="M${f(x + 6 * u * Math.cos(a))} ${f(y + 6 * u * Math.sin(a))}L${f(x + 11 * u * Math.cos(a))} ${f(y + 11 * u * Math.sin(a))}" stroke="#fff" stroke-width="${s(1)}"/><circle cx="${f(x + 11 * u * Math.cos(a))}" cy="${f(y + 11 * u * Math.sin(a))}" r="${s(1.8)}" fill="#fff"/>`;
  });
  return m;
}

const cache = new Map<string, string>();

function layer(id: string, p: Photo) {
  const { w, h } = p;
  const u = Math.min(w, h) / 400; // one "point" of line art, so marks look the same on every photo
  const P = ([x, y]: [number, number]) => [x * w, y * h] as const;
  const nodes = p.nodes.map(P);
  let links = "";
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++)
      if (Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]) < p.reach * w) links += `M${f(nodes[i][0])} ${f(nodes[i][1])}L${f(nodes[j][0])} ${f(nodes[j][1])}`;
  const r = 24 * u; // honeycomb cell radius
  const hh = Math.sqrt(3) * r;
  const [fx, fy] = P(p.focus);
  const lime = "#d4f26a";
  const amber = "#f6b24a";
  return (
    `<defs>` +
    `<pattern id="${id}h" width="${f(3 * r)}" height="${f(hh)}" patternUnits="userSpaceOnUse" x="${f(fx)}" y="${f(fy)}"><path d="M0 ${f(hh / 2)}L${f(r / 2)} 0H${f(1.5 * r)}L${f(2 * r)} ${f(hh / 2)}L${f(1.5 * r)} ${f(hh)}H${f(r / 2)}ZM${f(2 * r)} ${f(hh / 2)}H${f(3 * r)}" fill="none" stroke="#fff" stroke-width="${f(0.7 * u)}"/></pattern>` +
    `<radialGradient id="${id}f" gradientUnits="userSpaceOnUse" cx="${f(fx)}" cy="${f(fy)}" r="${f(0.62 * Math.min(w, h))}"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".55" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
    `<mask id="${id}m"><rect width="${w}" height="${h}" fill="url(#${id}f)"/></mask>` +
    `<filter id="${id}g" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="${f(3 * u)}"/></filter>` +
    `</defs>` +
    `<rect width="${w}" height="${h}" fill="url(#${id}h)" mask="url(#${id}m)"/>` +
    `<path d="${links}" stroke="#fff" stroke-opacity=".55" stroke-width="${f(0.8 * u)}" fill="none"/>` +
    p.cells.map(({ at, kind }) => {
      const [x, y] = P(at);
      return `<path d="${hexPath(x, y, 21 * u)}" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-opacity=".9" stroke-width="${f(1.1 * u)}"/>` + glyph(kind, x, y, u);
    }).join("") +
    nodes.map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(5 * u)}" fill="#fff" opacity=".35" filter="url(#${id}g)"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(2 * u)}" fill="#fff"/>`).join("") +
    p.hits.map(({ at, tone }) => {
      const [x, y] = P(at);
      const c = tone === "lime" ? lime : amber;
      const b = 16 * u;
      const k = 6 * u;
      return (
        `<circle cx="${f(x)}" cy="${f(y)}" r="${f(9 * u)}" fill="${c}" opacity=".6" filter="url(#${id}g)"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(4 * u)}" fill="${c}"/>` +
        `<circle cx="${f(x)}" cy="${f(y)}" r="${f(10 * u)}" fill="none" stroke="${c}" stroke-opacity=".8" stroke-width="${f(u)}" stroke-dasharray="${f(9 * u)} ${f(5 * u)}"/>` +
        `<path d="M${f(x - b)} ${f(y - b + k)}v${f(-k)}h${f(k)}M${f(x + b - k)} ${f(y - b)}h${f(k)}v${f(k)}M${f(x + b)} ${f(y + b - k)}v${f(k)}h${f(-k)}M${f(x - b + k)} ${f(y + b)}h${f(-k)}v${f(-k)}" stroke="#fff" stroke-width="${f(1.1 * u)}" fill="none"/>`
      );
    }).join("") +
    // measurement ruler along the left edge: fine ticks, every fifth one longer
    `<g stroke="#fff" stroke-opacity=".45" stroke-width="${f(0.8 * u)}">` +
    Array.from({ length: 21 }, (_, i) => {
      const y = h * (0.2 + i * 0.03);
      return `<path d="M${f(10 * u)} ${f(y)}h${f((i % 5 ? 5 : 10) * u)}"/>`;
    }).join("") +
    `</g>` +
    `<g class="plant-scan-beam" style="--scan-h:${h}px"><rect x="0" y="${f(-40 * u)}" width="${w}" height="${f(40 * u)}" fill="url(#${id}b)"/><path d="M0 0H${w}" stroke="#f2ffd0" stroke-width="${f(1.2 * u)}"/></g>` +
    `<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lime}" stop-opacity="0"/><stop offset=".85" stop-color="${lime}" stop-opacity=".2"/><stop offset="1" stop-color="#f2ffd0" stop-opacity=".85"/></linearGradient>`
  );
}

/**
 * A plant photograph under analysis. The photo is drawn inside the same SVG as the
 * network, so any crop (`align`) moves both together and the nodes stay on the leaves.
 * `scan={false}` shows the photo only. Children render above (headings, glass cards).
 */
export function PhotoScan({ photo, scan = true, align = "xMidYMid", className, artClassName, children }: {
  photo: PhotoKey; scan?: boolean; align?: `x${"Min" | "Mid" | "Max"}Y${"Min" | "Mid" | "Max"}`; className?: string; artClassName?: string; children?: React.ReactNode;
}) {
  const p: Photo = PHOTOS[photo];
  const id = "ph" + useId().replace(/[^a-zA-Z0-9]/g, "");
  let net = "";
  if (scan) {
    const key = id + photo;
    net = cache.get(key) ?? layer(id, p);
    cache.set(key, net);
  }
  return (
    <div className={cn("relative overflow-hidden", className)}>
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
