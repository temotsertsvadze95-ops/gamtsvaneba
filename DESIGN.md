# Design system — გამწვანება

Direction: **botanical scientific overlay**. The whole app is deep forest green, sitting on dimmed real foliage. Real plant photographs carry a thin white analysis network drawn directly on their leaves, trunks and crowns, as if the plant is being scanned. Data sits on frosted glass cards. Lime is the only signal colour. The user pinned this look with a plant-scan reference and chose dark everywhere. It stays field-ready: white text at high contrast, big targets, one obvious action per screen.

## Color

Tokens live in `src/app/globals.css` (`:root`, `color-scheme: dark`) and are exposed as Tailwind colours.

| Token | Value | Use |
|---|---|---|
| `background` | `oklch(0.2 0.035 152)` deep forest | page ground, under the photo backdrop |
| `card` | `oklch(0.36 0.035 150 / 0.42)` | glass cards, tiles, inputs (always with blur) |
| `foreground` | `oklch(0.97 0.008 120)` | text |
| `lime` = `primary` | `oklch(0.87 0.165 118)` on `oklch(0.22 0.05 145)` | primary action, active nav, the one highlighted tile, detected points |
| `muted-foreground` | `oklch(0.84 0.02 130)` | secondary text (kept bright for sunlight) |
| `border` / `input` | white at 14% / 22% | hairlines |

Rules:
- **Lime** marks only what to press, what is current, or a healthy detection.
- **Amber** marks a detection that needs attention (pests, damage).
- **Red** (`red-300` text, `red-500/20` fill) is only for overdue work and dried-out plants. Alerts use a red ring, never a red card fill.
- Status colours on dark use the light shades (`*-200`/`*-300`) on `/20` fills. Never use `*-700` text.

## Type

- **Font:** Noto Sans Georgian 400–800, self-hosted via `@fontsource`.
- **`h1`:** weight 800, tracking −0.02em, balanced. Heroes use 2–3rem on phones and up to 3.75rem on desktop.
- **Section headings:** `text-lg font-extrabold`.
- **Meta text:** at least 12px. Numbers use `tabular-nums`.

## Shape & depth

- **Radius:** base `1rem`. Cards and tiles are `rounded-3xl`; hero bands are `rounded-[2rem]` and bleed edge to edge on phones (`-mx-4 rounded-b-[2rem]`). Buttons, badges, tabs and nav items are fully round.
- **Depth:** glass, not shadow. A 1px white/12 border, a faint inset top highlight, a soft dark drop shadow, and `backdrop-blur`.

## Components

- **Button** (`ui/button.tsx`):
  - `default` = lime pill with forest text; `dark` = white/10 glass pill; `outline` = glass pill with border.
  - Heights are 44px on phones and 40px from `md` up.
  - Disabled = solid muted fill plus the reason, never opacity.
- **App backdrop:** `leaves-dark.jpg`, fixed, at 45% opacity under a forest gradient. Every screen sits on real foliage.
- **Chrome:** the sidebar is `bg-black/25` glass with a hairline; the header is transparent with glass icon buttons; the phone bottom nav is a floating `bg-black/35` glass pill with a raised lime scan button in the middle.
- **Photo hero:** a `PhotoScan` filling a rounded band, darkened top and bottom by a gradient so white text reads. Data goes on a glass card inside it (home: the plant health bar).
- **Plant hero:** a reference photo by plant kind (tree, grass, otherwise seedling) under scan, with the crew's newest field photo framed in the top-right corner as proof. The health badge is pinned to its bottom edge.
- **PageHeader `photo`:** list screens for the monitoring sections open on a scanned photo behind the title (plants = ivy, areas = park, issues/disease = leaf veins, species = leaves). Other screens keep the plain header.
- **Top bar:** transparent over the hero; once the page scrolls it frosts (forest at 72%, `backdrop-blur-xl`, hairline bottom border) so icons never sit on content.
- **Plant hero:** the crew's newest field photo of this plant leads, labelled "ბოლო საველე ფოტო". The scan-network reference photo is only the fallback when no field photo exists, because the network must not pretend to measure a different plant.
- **Phone navigation:** sections that don't fit the 5-slot bottom bar (Plants, Schedules, My tasks, admin pages) are listed at the top of /profile on phones (`moreNav` in `app-shell.tsx`).
- **TaskCard:** glass `surface` row. The status badge sits above the title, so long Georgian titles get the full width. Left: a 72px round proof photo, a lens with a soft green ring and glow and a dark inner vignette (no white sheen), or the task-type icon tile. Demo proof photos are real plant photos with a clear, natural grade (no haze) (`public/photos/field`, three per scene). Right: a round glass arrow button. Overdue = red ring.
- **StatCard:** glass tile with a round icon and an 800-weight number. The `highlight` tone (lime fill) goes on the single most important tile.
- **Segmented tabs:** glass pill track; the active segment is a white pill with forest text.
- **Scan viewfinder:** a scanned seedling photo with lime corner brackets and a central lime camera button.

## Plant analysis overlay

`src/components/photo-scan.tsx` is the signature element. **The lines belong to the plant, not the page.**
- `PhotoScan photo align`: draws the photo and its network inside one SVG, so any crop (`align`, e.g. `xMidYMax` for a plant in the lower half) moves both together and the nodes stay on the leaves. Children render on top.
- `PHOTOS` is the registry: each of the six photos in `public/photos/` carries:
  - `nodes`: points placed by hand on that photo's leaves, trunk and crown; links join nodes closer than `reach`
  - `cells`: highlighted honeycomb cells holding a white reading glyph (molecule, droplet, spores, bug)
  - `hits`: detected areas, as a glowing lime or amber point with a dashed ring and focus brackets
  - `focus`: the centre of the honeycomb, which fades out from there
- The overlay also draws a measurement ruler on the left edge.
- Line weight scales with the photo (`u = min(w,h)/400`), so marks look the same on every photo.
- **Adding a photo:** add it to `public/photos/`, credit it in `public/photos/CREDITS.md`, and give it real node coordinates. Read them off the image; never use a generic grid.
- White lines need a dark photo or a darkening gradient under them.

## Plant illustrations

`src/components/plant-art.tsx` draws flat SVG plants (tree, shrub, flower, grass, sprig) from a seed. They are decorative and always `aria-hidden`.
- `PlantThumb`: a round crop of a real photo of that kind of plant (tree, grass, other), whose ring shows health (lime healthy, emerald new, amber damaged, red dried out). Always pair it with the health label in text. Used in plant rows.
- Area cards show a plant peeking from a corner; empty states and the task success card show a sprig.

## Surfaces

`surface` (a Tailwind utility in `globals.css`) is the one card shell: `rounded-3xl`, glass card fill, white/12 border, inset highlight, `backdrop-filter: blur(18px) saturate(1.2)`. `Card` uses it too. Use it for any list row that is not a `Card`. Never nest one `surface` inside another. Grid children get `[&>*]:min-w-0` so long Georgian names truncate instead of widening the page.

## Motion

- Press feedback only (`active:scale-[0.98]`, arrow nudge on hover).
- **One authored moment: the scan network is alive** (CSS keyframes `ps-*` in `globals.css`, timings computed per photo in `photo-scan.tsx`).
  - **Growth (≈3.4s, once):** links draw outward from the plant's base along the shortest routes, at a speed set by their length. Each dot pops and flares as its first link arrives. The honeycomb fades in, and reading cells draw when their nearest dot is reached.
  - **Monitoring (loops after ≈4.8s):**
    - A soft scanning point walks the growth tree and back. The walk is a closed loop, so it never jumps back to the start; one lap is ≈40s.
    - Each dot flashes lime as the point first reaches it.
    - One link in three fades out and redraws every 16s, each on its own offset.
    - Up to three triangles of linked dots light faintly, then fade.
    - One dot in four, and every detected point, pulses slowly.
  - Glows are radial gradients, never blur filters, so the loops stay cheap. Loops pause while the photo is off screen (`data-scan-off`, IntersectionObserver).
  - **Reduced motion:** the finished network is shown still. Only the pulsing dots keep a slow opacity-only breathe.
- On the QR scanner only (`.ps-beam`), a soft lime analysis beam sweeps down the photo every 5.5s (`plant-scan-beam`), hidden under reduced motion.
