# Changelog

Record significant changes and decisions. Newest first.

## 2026-12-17: B1 applied and verified on the real project (Person 1)
- Migration applied to the team Supabase project; `.env.local` filled in. Two values were in the wrong variables (URL and anon key swapped, URL had a `/rest/v1/` suffix); corrected in place. The new-style keys (`sb_publishable_...`, `sb_secret_...`) work with `supabase-js`.
- Checked against the live project with throwaway scripts (no keys printed): both keys can read both tables; anon insert and anon `reset_demo_data()` are refused (401, code 42501); service role can insert, delete and reset; first insert got `DM-` numbering and reset restarts it; Realtime delivers INSERT, UPDATE and DELETE on `shipments` and INSERT and DELETE on `shipment_events` to an anon subscriber. Database left empty.
- Finding for B5: events fired right after the channel reports SUBSCRIBED can be missed. After subscribing, refetch once so nothing is lost in the gap.
- Remaining B-tasks: B2 API routes, B3 server ETA use, B4 simulator, B5 realtime hooks, B6 swap, B7 deploy.

## 2026-12-17: B1 migration written (Person 1)
- Added `supabase/migrations/20261217000000_shipments.sql` and `supabase/README.md`: `shipments` and `shipment_events` tables (snake_case mirror of the shared types, check constraints for every bound in the contract), `DM-` reference sequence starting at 1001, `updated_at` trigger, events `seq` tie-breaker, indexes, RLS with read-only policies for `anon` and `authenticated` (all writes via the service role in API routes), `reset_demo_data()` for the simulator reset (service role only) and Realtime publication for both tables.
- Verified in PGlite (in-process Postgres, throwaway script, not Supabase itself): applies and re-applies, constraints reject bad data, events with equal timestamps keep order, anon cannot write or reset, service role reset restarts numbering, cascade delete, publication membership. Still to verify against the real project once keys are in `.env.local`.
- B1 stays unticked until the migration is applied to the real project.

## 2026-12-17: B0 delivered (Person 1): shared types, schemas, fixtures and hooks
- Added `src/types/shipment.ts` (contract types plus `TickResult`, `SeedResult`, `ResetResult`), `src/lib/shipments/` (`schemas.ts`, `eta.ts`, `stats.ts`, `errors.ts`, `fixtures.ts`, `fixture-store.ts`, `client.ts`), `src/lib/realtime/changes.ts`, `src/lib/simulator/demo-data.ts` and the four hooks in `src/hooks/shipments/`.
- Data is an in-memory demo store (9 deterministic shipments covering every status). It enforces the same validation and error codes as the API contract and notifies hooks on every change, so the UI updates live. State is per browser tab; B5 and B6 swap the internals of `client.ts` and `realtime/changes.ts` without changing any signature.
- Contract clarifications (no breaking change): hook `data` is `undefined` while the first load runs, `useShipment` gives `null` for an unknown id, `useShipmentEvents` errors with `NOT_FOUND`, `useShipments` keeps the previous page while a new query loads, and write calls throw `ApiClientError` with `code` and `fields`. `avgDelayMinutes` is the mean delay of shipments that were ever delayed (0 if none).
- Also written early because the fixtures need them: `eta.ts` (B3 logic, haversine at 80 km/h) and parts of `demo-data.ts` (B4). B3 and B4 stay open until used by the real API and simulator.
- Verification: lint, typecheck and build pass. Behaviour checked with throwaway scripts (not committed; there is no test runner): 18 groups on the store (validation, filters, search, pagination, sort, create, tick to delivery repeated 6 times, delay 404/409, seed, reset, ETA) and 10 on the hooks in a jsdom React render (loading, live updates, id and filter switching, unsubscribe). The scripts caught one bug, fixed: events with identical timestamps came back oldest first.
- For B1: give `shipment_events` a stable order tie-breaker (for example an identity `seq` column) and order by `created_at desc, seq desc`.

## 2026-12-17: Dashboard and landing updates
- Person 2 updated seven-day shipment activity to a monochrome area chart and moved the status breakdown into the shared shadcn chart wrapper. Landing tasks L1–L5 are checked. Dashboard data acceptance awaits the shared hooks.

## Person 2 visual update

- Adapted the uploaded hero reference across the existing landing, overview and shipment list routes. Added a shared wordmark and action styles, a subtle grid behind the hero, and a framed shipment preview.
- Lint, typecheck and production build passed. All three production routes returned HTTP 200. Browser checks covered desktop and tablet screenshots and horizontal overflow at a 375px mobile viewport.

## 2026-12-17 Person 2 frontend

- Added the public landing page with a static shipment preview, the responsive dashboard shell, shared shipment presentation components, overview charts and a filterable shipment table.
- The dashboard routes show data-unavailable states until Person 1 supplies the agreed hooks. Sample data is confined to the public preview.

## 2026-12-17 Dashboard design tokens

- Applied the Checkpoint 1 light-theme tokens, connected Tailwind's sans font to Geist, and added separate status fills and badge text colours. Each badge text and background pair exceeds 4.5:1 contrast.
- Lint, typecheck and production build passed. The build needed network access to download Geist and Geist Mono. Person 3's token review is pending.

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
- T2: Connected map popups and shipment details to shared fixtures. Verified mobile route map and recovery after demo IDs expire. Movement preview remains separate.
- Added a saved white or charcoal map preference shared by tracking and shipment details.
- T3: Added newest-first tracking history through useShipmentEvents. Verified fixture ordering, change notifications and rendered event times.
- T4: Added shipment creation from the map with shared validation, branch choices, success notification and details redirect. Verified consecutive demo submissions.
- Merged the landing and dashboard frontend into tracking. Added a Suspense boundary around the pathname-aware dashboard shell for dynamic shipment routes.
