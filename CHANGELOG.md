# Changelog

Record significant changes and decisions. Newest first.

## 2026-12-17: Design references wired in (docs only)
- Reference images are now in `design-references/` as `herooo.png` and `dashbord.jpg` (not the names first planned). Updated the links in `DESIGN.md` and `TASKS.md` to match, and removed the "images missing" note.
- `DESIGN.md`: added what each image shows and what we take or leave (for example no announcement pill, no coloured feature icons, no gradient chart fill, no invented trend percentages).
- `AGENTS.md`: added the standing rule that every frontend task starts by reading `DESIGN.md`, inspecting the reference images and using the `frontend-design` skill.

## 2026-12-17: Visual references and shared design rules (docs only)
- `DESIGN.md`: recorded the Dub-inspired landing reference and the minimal monochrome dashboard reference, plus shared rules (Geist, primary `#171717`, background `#FFFFFF`, sidebar `#F7F7F7`, border `#E5E5E5`, muted `#737373`, radius 6 to 8px). Colour is reserved for shipment status; charts that are not about status are monochrome.
- `TASKS.md`: D0 now means applying these tokens to `globals.css` (including `--radius` 0.625rem to 0.5rem and sidebar `#FAFAFA` to `#F7F7F7`); both frontends must open the reference images and use the `frontend-design` skill before building screens.
- Proposed status colours (blue, amber, green, grey) are unconfirmed until D0. Dark mode is an open question.
- `design-references/landing-page.png` and `dashboard.png` are not in the repo yet, so the image links in `DESIGN.md` are broken until they are added.
- No code or tokens changed.

## 2026-12-17: Landing page and route change (docs only)
- Added a public landing page to `PRD.md`, `TASKS.md` and `DESIGN.md`, owned by Person 2 (`src/app/page.tsx`, `src/components/landing/**`). New tasks L1-L6, scheduled in M2 and M3.
- Route change: Overview moves from `/` to `/dashboard` (`src/app/(dashboard)/dashboard/page.tsx`). All other routes unchanged. The landing page sits outside the `(dashboard)` route group so it never gets the sidebar.
- Sidebar active-route rule updated to path-prefix matching so `/shipments/new` and `/shipments/:id` keep Shipments active.
- Decision: the landing page uses only static sample data, so it has no dependency on the backend or Person 3. Backend contracts, shared types, database requirements and Person 3's tasks are unchanged.
- Note: the landing page is a team scope addition recorded in `PRD.md`; `CHECKPOINTS.md` (official requirements) is intentionally unchanged.
- No code written.

## 2026-12-17: Checkpoint 1 task plan
- Rewrote `TASKS.md`: three roles (Backend and Core, Frontend Dashboard, Frontend Tracking) with checklists, exact file ownership, shared TypeScript types, API contracts, fixed routes, dependencies and acceptance criteria. No feature code written.
- Decisions: ticks are driven by the simulator page because Vercel has no background process; hooks first return fixtures, then switch to the real API with the same signatures so frontends are never blocked; the API is the only write path (RLS: anon read only); `src/app/page.tsx` placeholder is replaced by the Overview page.
- `DESIGN.md`: added shipment status presentation (labels and icons) and working rules for the two frontends. Brand direction is still undecided.

## 2026-12-17: PRD added
- Added `PRD.md` verbatim as provided by the team. Recorded Checkpoint 1 (Shipment Tracker) in `CHECKPOINTS.md` and a proposed, unassigned task breakdown in `TASKS.md`. No feature code written.

## 2026-12-17: Project foundation
- Scaffolded Next.js (App Router, TypeScript, Tailwind CSS v4, ESLint) in the repo root with `src/` and the `@/*` alias, using npm.
- Initialised shadcn/ui (style `base-nova`, neutral base colour, Lucide icons) and added: button, card, table, badge, dialog, input, label, sidebar, chart, separator, tabs, select, dropdown-menu, tooltip, skeleton, sheet, scroll-area, avatar, sonner.
- Installed recharts, lucide-react, @supabase/supabase-js, @supabase/ssr, leaflet, react-leaflet, @types/leaflet, zod.
- Added Supabase browser and server client helpers (`src/lib/supabase/`) and lazy Zod env validation (`src/lib/env.ts`). No product features.
- Installed the official Anthropic `frontend-design` skill unmodified into `.claude/skills/frontend-design/` and `.agents/skills/frontend-design/` (from github.com/anthropics/skills at commit c82f95b).
- Added `typecheck` script. `.gitignore` now ignores `.env*` except `.env.example`.
- Decision: kept Next.js's generated agent-rules blocks inside `AGENTS.md`, because `next dev` re-adds them otherwise.
- Decision: the shadcn CLI generated `cn` imports from the `cn` npm package (shadcn-maintained) instead of `clsx` + `tailwind-merge`. Left as generated.
- Not done: `PRD.md` was not in the repo, so it could not be preserved. `CHECKPOINTS.md` and the `TASKS.md` assignments are templates awaiting official content. (Resolved in the PRD entry above.)

## 2026-12-17: Tracking map preview (Person 3)
- Added /map with six simulated shipments, status filters, route previews and playback controls. Demo IDs have no details links. Shared hooks, design review and live integration remain pending.
- Added map search by reference or city, route focus and progress bars. Verified mobile selection and desktop marker count.
- Refined map contrast and mobile filters. Added expanded view, street colors and route labels.
