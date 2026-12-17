# Design System

Shared by the whole team. Change tokens in one place (`src/app/globals.css`), not per component.

> Status: starter defaults. The brand direction (palette, display typeface, layout concept) is
> **not decided**. Decide it once as a team, using the `frontend-design` skill and `PRD.md`,
> then record it in "Brand direction" below.

## Foundations (current)
- **Components:** shadcn/ui (style `base-nova`) in `src/components/ui/`. Reuse before building new ones.
- **Styling:** Tailwind CSS v4. Colours come from CSS variables in `src/app/globals.css` (`--background`, `--primary`, `--muted`, `--chart-1..5`, `--sidebar-*`, light and dark). Use semantic classes (`bg-background`, `text-muted-foreground`), not raw hex.
- **Typeface:** Geist Sans and Geist Mono (`next/font`, set in `src/app/layout.tsx`). Placeholder until Brand direction is chosen.
- **Icons:** Lucide React only.
- **Charts:** Recharts through the shadcn `chart` wrapper (`ChartContainer`), using `--chart-*` colours.
- **Maps:** Leaflet via React Leaflet, client-only (`next/dynamic`, `ssr: false`).
- **Notifications:** `sonner` toasts. Same verb in the button and the toast ("Save" then "Saved").

## Rules
- Mobile-first and responsive; visible keyboard focus; respect `prefers-reduced-motion`.
- Colour is never the only carrier of meaning (status badges also carry text or an icon).
- Sentence case, plain verbs, specific errors that say how to fix the problem.
- Empty states say what to do next.
- Restrained motion: only for user-triggered changes unless it earns attention.
- One border radius scale from `--radius`; do not mix ad-hoc radii.
- Charts and tables: label units, handle empty and loading states (`Skeleton`).

## Layout
- Two layouts. The landing page (`/`) is public and standalone: no sidebar, its own minimal nav. Every dashboard route (`/dashboard`, `/shipments`, `/map`, `/simulator`) uses the shadcn `Sidebar` shell in `src/app/(dashboard)/layout.tsx`. Neither is built yet.
- Page = title, optional actions, then content. Keep line length under 80 characters for prose.

## Shipment status presentation
One definition, used by `StatusBadge`, chart series and map markers so all screens agree.
Colours are semantic tokens (`--status-pending`, `--status-in-transit`, `--status-delayed`, `--status-delivered`) added to `src/app/globals.css` once Brand direction is chosen. Colour is never the only signal: every status also has an icon and a label.

| Status | Label | Lucide icon |
| --- | --- | --- |
| `pending` | Pending | `Clock` |
| `in_transit` | In transit | `Truck` |
| `delayed` | Delayed | `TriangleAlert` |
| `delivered` | Delivered | `CircleCheck` |

## Working rules for the two frontends
- Both frontend owners (see `TASKS.md`) design with the `frontend-design` skill against this file. No page-specific colours, fonts or radii.
- Brand direction is drafted by the dashboard owner and reviewed by the tracking owner before page work starts. Later changes need both to agree.
- Shared pieces live in `src/components/shared/`. Need something new there? Ask its owner instead of copying it.

## Landing page
Owner: dashboard owner (Person 2). Built with the `frontend-design` skill and the same Brand direction and tokens as the dashboard; the landing page may be more expressive but must feel like the same product.

- Content, in order: minimal nav, hero (headline, short description, primary "Launch Dashboard" button), large product preview (shipment tracking and analytics), three features (real-time tracking, shipment visibility, analytics), optional one-line footer. Nothing else.
- Nav: wordmark and the "Launch Dashboard" button; at most one anchor link. The button label is always "Launch Dashboard" and always goes to `/dashboard`.
- Preview: composed from the real shared components with static sample data labelled as sample. No live data, Supabase, API calls or Leaflet. Draw the route rather than embedding a map.
- Avoid: stock logistics imagery (trucks, containers, globes), gradient washes, identical card grids, invented statistics, logos or testimonials, and the template traits listed in the skill.
- Motion: one subtle orchestrated entrance on load, nothing scattered; CSS only; disabled under `prefers-reduced-motion`.
- Responsive from 375 px up, keyboard focus visible, one `h1`, readable contrast in light and dark.
- The plan (tokens, wireframe, review notes) is recorded here once drafted (task L1).

## Brand direction (to fill in)
- Palette (4 to 6 named hex values): _TBD_
- Type roles: _TBD_
- Layout concept: _TBD_
- Principles: _TBD_
