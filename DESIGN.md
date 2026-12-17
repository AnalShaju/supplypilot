# Design System

Shared by the whole team. Change tokens in one place (`src/app/globals.css`), not per component.

> Status: direction decided (see "Visual references" and "Shared design rules"). The tokens are
> **not yet applied** to `globals.css`; that is task D0 (Person 2). Open items are listed at the end.

## Visual references
Both frontend developers must look at the relevant reference image **and** use the `frontend-design` skill before building any screen. The references are inspiration, not exact copies. Keep one visual identity across the whole app.

> The images live in `design-references/`: `herooo.png` (landing) and `dashbord.jpg` (dashboard). The filenames are spelled as they are in the repo; do not rename them without updating every link.

### Landing page: Dub-inspired SaaS landing page
![Landing Page Reference](./design-references/herooo.png)

- Large centred hero headline.
- Minimal navigation.
- Black primary CTA button.
- White background.
- Large product preview.
- Generous whitespace.
- Subtle animations.

What the image shows, and what we take or leave:
- Take: slim top nav (wordmark left, links centre, one ghost button and one black button right); centred hero with a large, light-weight headline and a grey two-line description; a black primary button next to a white outlined secondary button; white page; a product window that starts under the hero and runs off the bottom of the view.
- Leave: the announcement pill above the headline (extra element), the dropdown-heavy nav (ours has a wordmark, at most one anchor link and "Launch Dashboard"), the coloured feature-tab icons (colour is reserved for status) and the tinted background wash behind the preview.
- Optional: the very faint grid texture behind the hero, only if it stays barely visible.

### Dashboard: minimal monochrome SaaS dashboard
![Dashboard Reference](./design-references/dashbord.jpg)

- Compact sidebar with Lucide icons.
- White and light-grey backgrounds.
- Thin neutral borders.
- Minimal statistics cards.
- Monochrome Recharts visualizations.
- Compact data tables and filters.
- Small border radii.
- No excessive shadows or gradients.

What the image shows, and what we take or leave:
- Take: left sidebar with small grouped section labels, Lucide icon plus label rows and settings pinned at the bottom; a thin top bar with a sidebar toggle, page title and one black action button on the right; a row of four stat cards, each with a small label, a large number, a small pill and one short line below; one wide chart card with a title, subtitle and range toggle (3 months, 30 days, 7 days); a tabbed table below with a column picker and an add button; 1px borders, small radii, white cards on a white page.
- Leave: the area chart's gradient fill (use flat or very light grey fills), and the up and down trend pills and trend wording unless we have real data for them. Do not invent percentages.
- Map to our app: stat cards are total, active, delayed, on-time rate and average delay (five cards, so allow the row to wrap); the chart card is created vs delivered over 7 days with the same title, subtitle and toggle pattern; the table pattern is the shipment list.

These references fix the visual direction, so the "avoid defaults" list in the `frontend-design` skill applies only to what they leave open: copy, layout details, the preview's composition and motion.

## Shared design rules
| Token | Value | Notes |
| --- | --- | --- |
| Font | Geist (Sans, plus Mono for IDs and coordinates only) | Already loaded via `next/font` in `src/app/layout.tsx` |
| Primary | `#171717` | Buttons, active states. The landing CTA is black |
| Background | `#FFFFFF` | |
| Sidebar | `#F7F7F7` | Current shadcn default is `#FAFAFA`; set it to this value |
| Border | `#E5E5E5` | Thin (1px), neutral |
| Muted text | `#737373` | |
| Border radius | 6 to 8px | Set `--radius: 0.5rem`. The shadcn default is 0.625rem (10px), so this is a change |
| Components | shadcn/ui | |
| Icons | Lucide React | |
| Charts | Recharts | Monochrome, see below |

**Colour is reserved for shipment status.** Everything else is neutral: no brand accent, no coloured buttons, cards or charts. The only other colour allowed is the destructive red for errors and delete confirmations.

Rules that follow:
- No gradients as decoration, no heavy shadows (at most a hairline or the shadcn default on popovers and dialogs).
- Charts that are not about status (for example created vs delivered) use neutral greys (`--chart-1..5` set to a grey ramp starting at `#171717`). Status charts (shipments by status) use the status colours below.
- The landing page follows the same tokens; its preview uses the same neutrals and status colours as the dashboard.

## Foundations
- **Components:** shadcn/ui (style `base-nova`) in `src/components/ui/`. Reuse before building new ones.
- **Styling:** Tailwind CSS v4. Colours come from CSS variables in `src/app/globals.css` (`--background`, `--primary`, `--muted`, `--chart-1..5`, `--sidebar-*`). Use semantic classes (`bg-background`, `text-muted-foreground`), not raw hex.
- **Icons:** Lucide React only.
- **Charts:** Recharts through the shadcn `chart` wrapper (`ChartContainer`).
- **Maps:** Leaflet via React Leaflet, client-only (`next/dynamic`, `ssr: false`).
- **Notifications:** `sonner` toasts. Same verb in the button and the toast ("Save" then "Saved").

## Rules
- Mobile-first and responsive; visible keyboard focus; respect `prefers-reduced-motion`.
- Colour is never the only carrier of meaning (status badges also carry text or an icon).
- Sentence case, plain verbs, specific errors that say how to fix the problem.
- Empty states say what to do next.
- Restrained motion: only for user-triggered changes unless it earns attention.
- One border radius scale from `--radius`; do not mix ad-hoc radii.
- Compact density in tables and filters: small type, tight rows, thin dividers.
- Charts and tables: label units, handle empty and loading states (`Skeleton`).

## Layout
- Two layouts. The landing page (`/`) is public and standalone: no sidebar, its own minimal nav. Every dashboard route (`/dashboard`, `/shipments`, `/map`, `/simulator`) uses the shadcn `Sidebar` shell in `src/app/(dashboard)/layout.tsx`. Neither is built yet.
- Page = title, optional actions, then content. Keep line length under 80 characters for prose.

## Shipment status presentation
One definition, used by `StatusBadge`, status chart series and map markers so all screens agree.
Colours are semantic tokens (`--status-pending`, `--status-in-transit`, `--status-delayed`, `--status-delivered`) added to `src/app/globals.css` in D0. Colour is never the only signal: every status also has an icon and a label.

| Status | Label | Lucide icon | Status colour |
| --- | --- | --- | --- |
| `pending` | Pending | `Clock` | neutral grey `#737373` |
| `in_transit` | In transit | `Truck` | blue `#2563EB` |
| `delayed` | Delayed | `TriangleAlert` | amber `#D97706` |
| `delivered` | Delivered | `CircleCheck` | green `#16A34A` |

Badge text uses the corresponding `--status-*-foreground` token on `--status-*-surface`. The light-theme contrast ratios are 7.17:1 for Pending, 6.16:1 for In transit, 6.84:1 for Delayed and 6.81:1 for Delivered.

The light-theme chart ramp runs from `#171717` through `#525252`, `#737373` and `#A3A3A3` to `#D4D4D4`.

## Working rules for the two frontends
- Both frontend owners (see `TASKS.md`) open the reference images, then design with the `frontend-design` skill against this file. No page-specific colours, fonts or radii.
- Person 2 applies the tokens (D0) and Person 3 reviews them before page work starts. Later changes need both to agree.
- Shared pieces live in `src/components/shared/`. Need something new there? Ask its owner instead of copying it.

## Landing page
Owner: Person 2. Follows the landing reference above and the shared tokens; it may be more spacious and more expressive than the dashboard but must feel like the same product.

- Content, in order: minimal nav, hero (large centred headline, short description, black primary "Launch Dashboard" button), large product preview (shipment tracking and analytics), three features (real-time tracking, shipment visibility, analytics), optional one-line footer. Nothing else.
- Nav: wordmark and the "Launch Dashboard" button; at most one anchor link. The button label is always "Launch Dashboard" and always goes to `/dashboard`.
- Preview: composed from the real shared components with static sample data labelled as sample. No live data, Supabase, API calls or Leaflet. Draw the route rather than embedding a map.
- Avoid: stock logistics imagery (trucks, containers, globes), gradient washes, identical card grids, invented statistics, logos or testimonials.
- Motion: one subtle orchestrated entrance on load, nothing scattered; CSS only; disabled under `prefers-reduced-motion`.
- Responsive from 375 px up, keyboard focus visible, one `h1`, readable contrast.
- The landing layout follows the reference's centered headline and large preview. A branch route and dispatch history give the preview a shipment-specific focus. The preview enters once when motion is enabled.

```
SupplyPilot                                  Launch Dashboard
                    Headline
                  Description
                Launch Dashboard
Shipment overview                                 Sample data
Scranton to Utica route        Seven-day shipment activity
Real-time tracking       Shipment visibility       Analytics
```

## Open items
- Dark mode: the references are light only. shadcn's dark tokens still exist in `globals.css` but are not designed. Decide whether Checkpoint 1 supports dark mode; until then, design and test the light theme only.
