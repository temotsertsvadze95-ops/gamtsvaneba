# Design system — გამწვანება

Direction: **forest field kit**. Deep forest-green panels with a lime signal colour on a sage paper ground, large rounded shapes, and photos of the actual plants. It was pinned by two references the user supplied (a plant-ID app and a landscaping app). The look is tuned for a crew working outdoors on phones: high contrast, big targets, and one obvious action per screen.

## Color

Tokens live in `src/app/globals.css` (`:root`) and are exposed as Tailwind colours.

| Token | Value | Use |
|---|---|---|
| `background` | `oklch(0.955 0.012 130)` sage paper | page ground |
| `card` | `oklch(0.995 0.003 120)` | cards, tiles, inputs |
| `foreground` | `oklch(0.24 0.045 145)` forest ink | text |
| `forest` | `oklch(0.27 0.05 148)` | hero bands, sidebar, bottom nav, `dark` buttons |
| `lime` / `lime-foreground` | `oklch(0.87 0.165 118)` / `oklch(0.25 0.05 140)` | primary action, active nav, the one highlighted tile, selection |
| `primary` | `oklch(0.34 0.07 145)` | links, focus, small accents |
| `muted-foreground` | `oklch(0.44 0.025 145)` | secondary text (kept dark for sunlight) |

Rules:
- **Lime** marks only what to press or what is current.
- **Red** is only for overdue work and dried-out plants. Alerts use a red *ring* (`ring-2 ring-red-300`), never a red card fill.
- **Priority** is neutral: `stone` for medium, and the outlined `strong` badge for high. Low is hidden.

## Type

- **Font:** Noto Sans Georgian 400–800, self-hosted via `@fontsource`.
- **`h1`:** weight 800, tracking −0.02em, balanced. Heroes use 2–3rem on phones and up to 3.75rem on desktop.
- **Section headings:** `text-lg font-extrabold`.
- **Meta text:** at least 13px. Numbers use `tabular-nums`.

## Shape & depth

- **Radius:** base `1rem`. Cards and tiles are `rounded-3xl`; hero bands are `rounded-[2rem]` and bleed edge to edge on phones (`-mx-4 rounded-b-[2rem]`). Buttons, badges, tabs and nav items are fully round (`rounded-full`).
- **Depth:** cards have no border. They use a soft offset shadow: `0 1px 2px …/0.06, 0 8px 24px -12px …/0.18`.

## Components

- **Button** (`ui/button.tsx`):
  - `default` = lime pill with forest text; `dark` = forest pill; `outline` = card pill with border.
  - Heights are 44px on phones and 40px from `md` up.
  - Disabled = solid muted fill plus the reason, never opacity.
- **Hero band:** forest section at the top of the dashboards, task detail and plant detail.
  - Round `bg-white/10` icon buttons for back, edit and delete.
  - A big `h1` with a lime arrow →.
  - `bg-white/10` stat tiles.
- **TaskCard:** white `rounded-3xl` row.
  - Left: a 64px proof photo, or the task-type icon tile.
  - Right: a round forest arrow button.
  - Overdue = red ring.
- **StatCard:** compact tile with a round icon and an 800-weight number. The `highlight` tone (lime fill) goes on the single most important tile.
- **Segmented tabs:** card pill track; the active segment is a forest pill.
- **Bottom nav (phones):** floating forest pill, 8px from the edges; the active item is a lime pill. Short labels keep each item to one line.
- **Sidebar (desktop):** forest panel; the active item is a lime pill.
- **Scan viewfinder:** forest square with lime corner brackets, an animated scan line (`@keyframes scanline`, motion-safe), and a central lime camera button.
- **Plant hero:** the newest field photo with the health badge pinned to its bottom edge. Details sit in rows with a status dot (lime = fine, red = late).

## Motion

- Press feedback only (`active:scale-[0.98]`, arrow nudge on hover).
- One ambient loop: the scan line, which honours `prefers-reduced-motion`.
