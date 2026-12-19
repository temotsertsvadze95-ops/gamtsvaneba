# Design system — გამწვანება

Direction: **dark botanical glass**. Every screen floats frosted-glass panes over a dimmed dark leaf photograph. Panes are smoky and translucent, outlined by a thin off-white hairline; hero panes carry a round concave notch. Type is crisp off-white at high contrast, display headings set in Mtavruli capitals. Metadata reads as editorial hairline pills; progress reads on segmented vertical meters; icons are thin line art. The user pinned this look with four glassmorphism references. Real plant photographs still carry the thin white scan network (below).

## Color

Tokens live in `src/app/globals.css` (`:root`, `color-scheme: dark`) and are exposed as Tailwind colours.

| Token | Value | Use |
|---|---|---|
| `background` | `oklch(0.16 0.025 152)` | ground under the photo backdrop |
| `card` | `oklch(0.34 0.03 150 / 0.2)` | glass panes (always with `backdrop-filter: blur(16px) saturate(1.35)`) |
| `hairline` | off-white at 34% | the 1px outline of every pane, pill, meter and icon ring |
| `foreground` | `oklch(0.97 0.006 110)` | text |
| `primary` | lime `oklch(0.88 0.2 124)` on dark `oklch(0.18 0.04 135)` | primary action pill, the logo badge, the task-done banner |
| `lime` | `oklch(0.9 0.17 112)` | accent: StatCard line icons (on a 10% lime tint), unread dots, the "newly planted" tag, scan-network detections |
| `lime-soft` | `oklch(0.96 0.06 118)` with dark text | the one highlighted tile (StatCard `highlight`, the home week-done tile), with a 60% lime border |
| `muted-foreground` | `oklch(0.86 0.012 120)` | secondary text (kept bright for sunlight) |
| `input` | off-white at 30% | field borders |

Rules:
- **Off-white** marks what to press and what is current. Active nav is a hairline glass pill, not a fill.
- **Status tones** are outlined: a `*-200/45` hairline, a `/10` tint, light text. Red is only for overdue work and dried-out plants, as a red hairline, never a red fill.

## Type

- **Font:** Noto Sans Georgian 400–800, self-hosted via `@fontsource`.
- **`h1` and `.display`:** weight 600, `text-transform: uppercase` (renders Georgian Mtavruli), tracking 0.03em, balanced. Section headings use `.display text-base`.
- **Meta text:** at least 12px. Numbers use `tabular-nums`, weight 600.

## Shape & depth

- **Radius:** base `1rem`. Panes are `rounded-3xl` (heroes `rounded-[2rem]`); buttons, pills, badges and nav items are fully round.
- **Depth:** glass, not shadow: 1px hairline, faint inset top highlight, a soft dark drop shadow, backdrop blur.
- **Notch** (`notch` utility): a round bite out of a pane's right edge (`--notch-r`, `--notch-y`), with a hairline circle tracing the cut. On the home hero a hairline ring holding a sprout icon sits in the bite (sibling element, outside the mask); the login card is notched without a ring.

## Components

- **Button** (`ui/button.tsx`): `default` = off-white pill with forest text; `dark` = hairline glass pill; `outline` = transparent hairline pill. 44px on phones, 40px from `md` up. Disabled = muted fill plus the reason, never opacity.
- **Inputs / select / textarea:** `white/5` glass, `input` hairline, off-white caret and focus ring.
- **App backdrop:** `leaves-dark.jpg`, fixed, at 45% opacity under a forest radial-plus-linear gradient, with three large blurred lime-green glows (top-left, right, bottom) screened over it.
- **Chrome:** the desktop sidebar is a floating glass pane with a hairline (inset 12px from the edges); the header is transparent with hairline icon buttons and frosts once the page scrolls; the phone bottom nav is a floating hairline glass capsule with a raised **white shutter** scan button in the middle. One name per place: "სკანერი", "ტერიტორიები", "ვადაგასული". The demo banner holds only "როლის შეცვლა"; data reset lives on /profile.
- **MetaPills** (`common.tsx`): one hairline pill holding short facts split by dots (home: date and role; login: territories, trees, care). Never wraps; keep it to two or three items.
- **VMeter** (`common.tsx`): a hairline capsule of stacked segments filling from the bottom, `role="meter"`. The employee home uses it for the week's completed tasks against open ones, with the `done/total` count and "კვირაში" under it; `aria-valuetext` reads the same count.
- **Home hero:** a notched glass pane: MetaPills, Mtavruli greeting, primary + glass actions, and the plant health bar under a hairline rule. The employee version adds the VMeter on the right and shows the next job under the rule (no nested card).
- **Plant hero:** the crew's newest field photo of this plant leads, labelled "ბოლო საველე ფოტო". The scan-network reference photo is only the fallback.
- **PageHeader `photo`:** monitoring list screens open on a scanned photo behind the title (plants = ivy, areas = park, issues = leaf veins, species = leaves).
- **Phone navigation:** sections that don't fit the 5-slot bottom bar are listed at the top of /profile on phones (`moreNav` in `app-shell.tsx`).
- **TaskCard:** glass `surface` row; status badge above the title. Left: a 72px rounded-rectangle (`rounded-2xl`) proof photo with a hairline border, or the task-type line icon in a matching hairline tile; extra proofs are small `rounded-lg` squares. Overdue = red hairline, with "ვადაგასული · date" on one line. Rows below the title: date, then area · plant, then assignee. Only high priority gets a pill.
- **TaskTypeIcon:** thin line icon in a hairline glass tile, tinted only by its stroke colour.
- **StatCard:** glass tile with a lime line icon in a lime-tinted ring and a 600-weight number. The `highlight` tone (pale `lime-soft` with dark text) goes on the single most important tile.
- **Scan viewfinder:** a scanned seedling photo, dimmed until the camera is on, with a "კამერა გამორთულია" chip, off-white corner brackets and a central white shutter button.
- **Filters:** `FilterBar` + `SearchInput` (`common.tsx`). Search stays visible; on phones the other filters fold behind a "ფილტრები" toggle with an active count.
- **Confirm:** `useConfirm()` (`confirm.tsx`) replaces `window.confirm` with the app Dialog; the confirm button is a red hairline outline, never a red fill.
- **Lists sort by need:** plants by next care date (red only when over a week late, count in the header); areas by damaged and dried plants plus open tasks, each card with a thin health bar.
- **Map:** OSM tiles dimmed by a CSS filter to sit in the dark UI; area markers are lime and grow with open tasks. The list/map choice is kept as `?view=map`.
- **Shortcuts:** `/` focuses the page search, `s` opens the scanner, `n` a new task (managers and admins).

## Plant analysis overlay

`src/components/photo-scan.tsx` is the signature element. **The lines belong to the plant, not the page.**
- `PhotoScan photo align`: draws the photo and its network inside one SVG, so any crop (`align`, e.g. `xMidYMax` for a plant in the lower half) moves both together and the nodes stay on the leaves. Children render on top.
- `PHOTOS` is the registry: each of the six photos in `public/photos/` carries:
  - `nodes`: points placed by hand on that photo's leaves, trunk and crown; links join nodes closer than `reach`
- The look is a quiet constellation: 1u hairlines at 70% white along the growth tree, fainter 32% cross-links, 1.5u nodes with a small soft halo. No cells, readings, tracer, ruler, spirals or polygons.
- Line weight scales with the photo (`u = min(w,h)/400`), so marks look the same on every photo.
- **Adding a photo:** add it to `public/photos/`, credit it in `public/photos/CREDITS.md`, and give it real node coordinates. Read them off the image; never use a generic grid.
- White lines need a dark photo or a darkening gradient under them.

## Plant illustrations

`src/components/plant-art.tsx` draws flat SVG plants (tree, shrub, flower, grass, sprig) from a seed. They are decorative and always `aria-hidden`.
- `PlantThumb`: a round crop of a real photo of that kind of plant (tree, grass, other), whose ring shows health (lime healthy, sky new, amber damaged, red dried out; the same `HEALTH_FILL` colours run through every health bar, badge and ring). Always pair it with the health label in text. Used in plant rows.
- Area cards show a plant peeking from a corner; empty states and the task success card show a sprig.

## Surfaces

`surface` (a Tailwind utility in `globals.css`) is the one pane: `rounded-3xl`, glass card fill, 1px `hairline` border, inset highlight, a soft white sheen from the top-left corner (`linear-gradient(150deg, white 7%, transparent 45%)`), `backdrop-filter: blur(16px) saturate(1.35)`. `Card` uses it too. Never nest one `surface` inside another; inside a pane, separate parts with a hairline rule. Grid children get `[&>*]:min-w-0` so long Georgian names truncate instead of widening the page. Lucide icons draw at stroke-width 1.5 everywhere.

## Motion

- Press feedback only (`active:scale-[0.98]`, arrow nudge on hover).
- **One authored moment: the scan network is alive** (CSS keyframes `ps-*` in `globals.css`, timings computed per photo in `photo-scan.tsx`).
  - **Growth (≈3.5s, once, starting at once):** hairlines draw slowly outward from the plant's base along the shortest routes, at a speed set by their length; each node and its halo fade in as the first line arrives. Then every third remaining link draws in as a faint cross-link, one after another, closing the pattern.
  - **After that, only two quiet loops:** one node in three breathes (halo 35% to 70%, scale 1 to 1.25, 9s), and one growth link in four fades and redraws every 26s, each on its own offset. Nothing moves faster than about a second once settled.
  - Glows are radial gradients, never blur filters, so the loops stay cheap. Loops pause while the photo is off screen (`data-scan-off`, IntersectionObserver).
  - **Reduced motion:** the finished constellation is shown still. Only the breathing halos keep a slow opacity-only breathe.
- On the QR scanner only (`.ps-beam`), a soft lime analysis beam sweeps down the photo every 5.5s (`plant-scan-beam`), hidden under reduced motion.
