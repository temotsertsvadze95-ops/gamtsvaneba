"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Real plant photography with a botanical analysis layer drawn directly over it.
 * Each photo carries its own nodes, placed on its actual leaves, trunks and crowns,
 * so the network follows the plant instead of floating over it like wallpaper.
 * Coordinates are fractions of the photo (0..1); the SVG uses the photo's own
 * aspect ratio with the same centred "cover" crop as the <img>, so they stay aligned.
 */

type Photo = {
  src: string;
  w: number;
  h: number;
  /** points on the plant */
  nodes: [number, number][];
  /** link nodes closer than this fraction of the photo width */
  reach: number;
};

export const PHOTOS = {
  sprout: {
    src: "/photos/sprout.jpg", w: 1600, h: 2000, reach: 0.28,
    nodes: [[0.975, 0.415], [0.65, 0.4], [0.56, 0.44], [0.74, 0.46], [0.99, 0.54], [0.78, 0.555], [0.55, 0.585], [0.625, 0.625],
      [0.43, 0.54], [0.26, 0.525], [0.075, 0.69], [0.15, 0.69], [0.28, 0.765], [0.61, 0.77], [0.69, 0.75], [0.81, 0.8],
      [0.975, 0.735], [0.375, 0.825], [0.14, 0.945], [0.56, 0.95]],
  },
  tree: {
    src: "/photos/tree.jpg", w: 1600, h: 2400, reach: 0.22,
    nodes: [[0.49, 0.3], [0.625, 0.317], [0.31, 0.36], [0.72, 0.367], [0.44, 0.41], [0.53, 0.44], [0.625, 0.48], [0.275, 0.53],
      [0.8, 0.52], [0.375, 0.56], [0.55, 0.56], [0.75, 0.6], [0.53, 0.655], [0.2, 0.66], [0.86, 0.67], [0.53, 0.75]],
  },
  park: {
    src: "/photos/park.jpg", w: 1600, h: 1067, reach: 0.24,
    nodes: [[0.106, 0.39], [0.19, 0.56], [0.39, 0.56], [0.5, 0.61], [0.63, 0.52], [0.83, 0.66], [0.59, 0.375], [0.55, 0.13],
      [0.875, 0.23], [0.27, 0.69], [0.4, 0.72], [0.69, 0.84], [0.125, 0.8], [0.94, 0.82], [0.33, 0.25], [0.74, 0.3]],
  },
  leaves: {
    src: "/photos/leaves-dark.jpg", w: 1600, h: 1067, reach: 0.24,
    nodes: [[0.12, 0.2], [0.3, 0.32], [0.22, 0.55], [0.42, 0.6], [0.55, 0.38], [0.68, 0.22], [0.66, 0.55], [0.82, 0.42],
      [0.9, 0.7], [0.74, 0.8], [0.5, 0.82], [0.3, 0.85], [0.08, 0.75], [0.95, 0.15]],
  },
  ivy: {
    src: "/photos/leaves-ivy.jpg", w: 1600, h: 2400, reach: 0.32,
    nodes: [[0.2, 0.18], [0.5, 0.14], [0.8, 0.22], [0.35, 0.32], [0.65, 0.36], [0.15, 0.45], [0.48, 0.5], [0.85, 0.5],
      [0.3, 0.64], [0.62, 0.66], [0.18, 0.8], [0.5, 0.82], [0.82, 0.78]],
  },
  veins: {
    src: "/photos/leaf-veins.jpg", w: 1600, h: 2546, reach: 0.32,
    nodes: [[0.5, 0.08], [0.5, 0.24], [0.5, 0.4], [0.5, 0.56], [0.5, 0.72], [0.5, 0.88], [0.18, 0.16], [0.82, 0.18],
      [0.2, 0.34], [0.8, 0.36], [0.17, 0.52], [0.84, 0.54], [0.2, 0.7], [0.8, 0.72]],
  },
  glossy: {
    src: "/photos/leaves-glossy.jpg", w: 1600, h: 1067, reach: 0.24,
    nodes: [[0.18, 0.4], [0.31, 0.43], [0.43, 0.44], [0.36, 0.54], [0.22, 0.62], [0.38, 0.65], [0.52, 0.49], [0.56, 0.31],
      [0.66, 0.2], [0.28, 0.16], [0.68, 0.42], [0.81, 0.53], [0.86, 0.62], [0.78, 0.69], [0.6, 0.82], [0.88, 0.12]],
  },
} satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof PHOTOS;

const f = (n: number) => n.toFixed(1);
const cache = new Map<string, string>();

/**
 * The network as a growing plant: links join nodes within `reach`, and the network
 * grows outward from the plant's base (its lowest node) along the shortest routes,
 * so lines spread up the stem and out along the leaves rather than appearing at once.
 */
function grow(nodes: (readonly [number, number])[], reach: number) {
  const n = nodes.length;
  const len = (a: number, b: number) => Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]);
  const adj: number[][] = nodes.map(() => []);
  const edges: [number, number][] = [];
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      if (len(a, b) < reach) { edges.push([a, b]); adj[a].push(b); adj[b].push(a); }
  let root = 0;
  nodes.forEach(([, y], k) => { if (y > nodes[root][1]) root = k; });
  // Dijkstra from the base; n is ~20, so the simple O(n²) form is plenty
  const dist = nodes.map(() => Infinity);
  const parent = nodes.map(() => -1);
  const done = nodes.map(() => false);
  dist[root] = 0;
  for (;;) {
    let a = -1;
    for (let k = 0; k < n; k++) if (!done[k] && dist[k] < Infinity && (a < 0 || dist[k] < dist[a])) a = k;
    if (a < 0) break;
    done[a] = true;
    for (const b of adj[a]) if (dist[a] + len(a, b) < dist[b]) { dist[b] = dist[a] + len(a, b); parent[b] = a; }
  }
  return { edges, root, dist, parent, len };
}

/**
 * The quiet layer: the plant mapped as a fine constellation. Hairlines grow slowly from the plant's
 * base along the shortest routes, joining tiny nodes on its leaves; a few fainter cross-links then
 * close the pattern. Afterwards only two things live: some nodes breathe, and now and then one link
 * fades and redraws. No cells, readings, tracer or ruler.
 */
function constellation(id: string, p: Photo) {
  const { w, h } = p;
  const u = Math.min(w, h) / 400;
  const nodes = p.nodes.map(([x, y]) => [x * w, y * h] as const);
  const { edges, dist, parent, len } = grow(nodes, p.reach * w);
  const GROW = 3.5; // seconds for the main lines to reach the farthest node
  const far = Math.max(1, ...dist.filter((d) => d < Infinity));
  const speed = far / GROW;
  const s = (t: number) => `${t.toFixed(2)}s`;
  const arr = dist.map((d) => 0.05 + (d < Infinity ? d / speed : GROW));
  const settled = 0.05 + GROW;
  const tree = edges.filter(([a, b]) => parent[a] === b || parent[b] === a);
  // every third remaining link becomes a faint cross-link, so the pattern closes without crowding
  const cross = edges.filter(([a, b]) => parent[a] !== b && parent[b] !== a).filter((_, k) => k % 3 === 0);
  const line = ([a, b]: [number, number], k: number, faint: boolean) => {
    const [from, to] = arr[a] <= arr[b] ? [a, b] : [b, a];
    const d = faint ? settled - 0.6 + k * 0.2 : arr[from];
    const t = faint ? 1.6 : Math.max(0.6, len(a, b) / speed);
    // one link in four slowly fades and redraws, each on its own offset
    const cyc = !faint && k % 4 === 2;
    return `<path class="ps-edge${cyc ? " ps-slow" : ""}" pathLength="1" d="M${f(nodes[from][0])} ${f(nodes[from][1])}L${f(nodes[to][0])} ${f(nodes[to][1])}" stroke-opacity="${faint ? ".32" : ".7"}" style="--d:${s(d)};--t:${s(t)};--c:${s(settled + 4 + ((k * 3.7) % 20))}"/>`;
  };
  return (
    `<defs><radialGradient id="${id}w"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset=".4" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
    `</defs>` +
    `<g fill="none" stroke="#fff" stroke-width="${f(1 * u)}" stroke-linecap="round">` +
    tree.map((e, k) => line(e, k, false)).join("") +
    cross.map((e, k) => line(e, k, true)).join("") +
    `</g>` +
    // tiny nodes: a soft halo and a point; one in three breathes slowly
    nodes.map(([x, y], k) => {
      const c = `cx="${f(x)}" cy="${f(y)}"`;
      return `<circle class="ps-halo${k % 3 === 0 ? " ps-breath" : ""}" ${c} r="${f(6 * u)}" fill="url(#${id}w)" style="--d:${s(arr[k])};--p:${s(settled + ((k * 1.9) % 7))}"/>` +
        `<circle class="ps-dot" ${c} r="${f(1.5 * u)}" fill="#fff" style="--d:${s(arr[k])}"/>`;
    }).join("") +
    beamSvg(id, p)
  );
}

/** The horizontal scan line that sweeps down the photo (animated only under .ps-beam). */
function beamSvg(id: string, { w, h }: Photo) {
  const u = Math.min(w, h) / 400;
  const lime = "#d4f26a";
  return `<defs><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lime}" stop-opacity="0"/><stop offset=".85" stop-color="${lime}" stop-opacity=".2"/><stop offset="1" stop-color="#f2ffd0" stop-opacity=".85"/></linearGradient></defs>` +
    `<g class="plant-scan-beam" style="--scan-h:${h}px"><rect x="0" y="${f(-40 * u)}" width="${w}" height="${f(40 * u)}" fill="url(#${id}b)"/><path d="M0 0H${w}" stroke="#f2ffd0" stroke-width="${f(1.2 * u)}"/></g>`;
}

/**
 * A plant photograph under analysis. The photo is drawn inside the same SVG as the
 * network, so any crop (`align`) moves both together and the nodes stay on the leaves.
 * `scan={false}` shows the photo only. Children render above (headings, glass cards).
 */
export function PhotoScan({ photo, scan = false, beam = false, align = "xMidYMid", className, artClassName, children }: {
  photo: PhotoKey; scan?: boolean; beam?: boolean; align?: `x${"Min" | "Mid" | "Max"}Y${"Min" | "Mid" | "Max"}`; className?: string; artClassName?: string; children?: React.ReactNode;
}) {
  const p: Photo = PHOTOS[photo];
  const id = "ph" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const box = useRef<HTMLDivElement>(null);
  let net = "";
  if (scan) {
    const key = id + photo;
    net = cache.get(key) ?? constellation(id, p);
    cache.set(key, net);
  } else if (beam) net = beamSvg(id, p);
  // the monitoring loops only run while the photo is on screen
  useEffect(() => {
    const el = box.current;
    if (!el || !(scan || beam)) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-scan-off", !e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [scan, beam]);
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
