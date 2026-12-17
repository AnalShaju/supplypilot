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
- Dashboard shell: shadcn `Sidebar` plus a content area. Not built yet.
- Page = title, optional actions, then content. Keep line length under 80 characters for prose.

## Brand direction (to fill in)
- Palette (4 to 6 named hex values): _TBD_
- Type roles: _TBD_
- Layout concept: _TBD_
- Principles: _TBD_
