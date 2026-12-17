# Changelog

Record significant changes and decisions. Newest first.

## 2026-12-17: Inventory backend and integration (Person 1): B9 to B14, B5, B6, simulator guard, merge with the frontend
- **B9** `supabase/migrations/20261218000000_inventory.sql` (idempotent, applied on the real project): `inventory_levels`, `daily_consumption`, `restock_approvals`, `forecast_events`, `shipments.product_id` and `destination_branch_id`, a trigger that adds delivered stock exactly once, read-only RLS, Realtime on the new tables, and `reset_demo_data()` that also clears approvals and forecast events but keeps inventory levels and history.
- **B10, B11, B12** New routes: `GET /api/inventory/{forecasts, forecasts/[branchId]/[productId], summary, events}`, `GET/POST /api/restock/approvals`, `POST /api/simulator/{inventory-seed, demand-spike}`. They reuse the forecast engine from B8 unchanged. Approval is protected by an expiring lock (`approving_until`), so simultaneous approvals give one 201 and the rest 409.
- **B13** Automatic recalculation (`src/lib/inventory/recalc.ts`) after create, tick, delay, approval, spike and seed, with the logging rules from the plan. A conditional `last_risk` update means racing requests write one event.
- **B5, B6, B14** Hooks and clients use the real API; one shared Realtime channel covers six tables. The inventory hooks and the shipment hooks keep their signatures.
- **Bug fix** Event history could list `departed` before `created`, because the app clock stamped simulator events while the database stamped creation. The simulator no longer sends `created_at`; verified 10 of 10 rounds.
- **Simulator guard** Seed, tick, delay, reset, inventory-seed and demand-spike need the `x-simulator-key` header, compared with `SIMULATOR_KEY` in constant time. Unset: open in development, closed (401) in production. New additive error code `UNAUTHORIZED` (401). `POST /api/shipments` and `POST /api/restock/approvals` stay open. **The simulator page does not send the key yet**; it works locally while `SIMULATOR_KEY` is empty. For production, Person 3 must add a field that calls `setSimulatorKey()` from `src/lib/simulator/access.ts`.
- Additive contract change: `productId` on `POST /api/shipments` now requires the destination to be a known branch (400 on `destination` otherwise).
- **Merge** Local branch `integration/all` = `origin/feature/frontend-tracking` (which already contains `origin/main`) plus this work. Two real conflicts, both resolved by keeping both behaviours: `src/lib/shipments/client.ts` (my API client with fixtures fallback and the simulator header, plus the frontend's `supplypilot:shipments-changed` event after writes) and `src/lib/realtime/changes.ts` (six-table channel, plus the frontend's window event and focus refetch). `src/lib/data-source.ts` now also falls back to fixtures when Supabase is not configured (the frontend's `liveShipmentData` rule). `origin/feature/supplypilot` (a187da3) was not merged: it is a separate implementation (catch-all API route, JSON-payload tables, its own types) that conflicts with the Checkpoint 1 and 2 backend in 15 or more files; the frontend-tracking branch already contains its UI.
- Checks before the merge: PGlite migration test 40 of 40; live inventory test against the real project 123 of 123; hooks and Realtime in jsdom 26 of 26. After the merge: `eslint src`, `typecheck` and `next build` clean (all 22 routes, 16 of them API routes), every page returns 200 from the production server, and the guard and Checkpoint 1 regression script passes 42 of 42 on the merged build. The live inventory test was **not** re-run on the merged build.
- Known caveats: stockout time moves with the moment of reading (stock is a snapshot); reference tie-break ordering is exact to DM-9999; recalculation is not atomic with the shipment write and only logs on failure; the real database holds demo data from testing (reset it from the simulator page).
- Not committed.

## 2026-12-17: B4 delivered (Person 1): simulator API
- New routes: `POST /api/simulator/seed`, `tick`, `delay`, `reset` (contract in `TASKS.md` section 5). Seed and delay take an optional body (empty is fine). Code: `src/lib/simulator/plan.ts` (pure rules: depart, move 8 to 15% per step, 10% chance to delay, 50% chance to resume, deliver at 100%), `src/lib/simulator/service.ts` (applies them to Supabase), `readOptionalJson` in `src/lib/api/http.ts`.
- Every change writes exactly one `shipment_events` row. Updates only apply if the row still has the `updated_at` that was read, so parallel ticks or delays cannot advance a shipment twice or lose an update (a delay retries up to 3 times, then answers 409).
- `createShipment` is now a bulk insert (`createShipments`, used by seed) with the same rollback if the events cannot be written.
- List ordering: rows of one bulk insert share `created_at` (Postgres `now()` is per statement), so ties now break on `reference` instead of `id`. This is exact while references have 4 digits (to DM-9999); a numeric sequence column in the B9 migration would remove that limit. An attempt to space rows 1 ms apart from the app clock was dropped because the app and Supabase clocks differ.
- Checks (throwaway scripts against the real project through the dev server, not kept): pure rules 34/34; API scenario 57/57 on two runs, covering empty state, seed validation, a full lifecycle of 11 shipments to delivery with per-tick invariants and per-shipment histories, delays, 5 parallel delays and 5 parallel ticks (no lost or ghost events), 405s and reset; ordering and paging 13/13 over three rounds; B2 regression after the refactor. Lint, typecheck and build clean; all four simulator routes build as dynamic. Database left empty.
- Open risk for B7: the simulator routes, including `reset`, are unauthenticated, as the contract specifies. Anyone with the deployed URL can wipe the demo data.
- Not committed.

## 2026-12-17: B2 delivered (Person 1): shipment API routes on Supabase
- New routes: `GET/POST /api/shipments`, `GET /api/shipments/[id]`, `GET /api/shipments/[id]/events`, `GET /api/stats`, with the contract of `TASKS.md` section 5 (`{data}`, `{data, meta}`, `{error:{code,message,fields?}}`). Writes use the service role client; reads use the anon client, so they see exactly what RLS lets the browser see.
- New server-side code: `src/lib/api/http.ts` (envelope, error mapping, `no-store`), `src/lib/shipments/service.ts` (reads and `createShipment`, reused later by B4 and B11), `src/lib/shipments/db.ts` (row mappers), `src/lib/supabase/admin.ts`. `getServiceRoleKey()` added to `env.ts`; `computeStats` now accepts the minimal fields it needs.
- Decisions: every handler calls `connection()` because with `cacheComponents` a GET that touches no request data would be prerendered and frozen at build (verified: all four routes build as dynamic). An unknown or non-UUID id is `NOT_FOUND`. Blank query params mean "not set". Search text is stripped of PostgREST filter characters and LIKE wildcards so it always matches literally. A page past the end returns an empty page with the real total, like the fixtures. Server errors never reach the client: the response is a generic `INTERNAL` message and the details are logged (capped at 200 chars). If the `created` event cannot be written, the shipment insert is undone.
- Known limit: `productId` on `POST /api/shipments` returns `INTERNAL` until the B9 migration adds `shipments.product_id`; without it the field is never sent, so manual shipments work. Cloudflare in front of Supabase blocks search text that looks like SQL (for example `'; drop table`); that returns the generic `INTERNAL` error.
- B3 ticked: `eta.ts` (B0) is now used server-side at creation.
- Checks: lint, typecheck and build clean. A 107-check scenario script ran twice against the real Supabase project through the dev server (create, 20 validation cases, 404s, event ordering, filters, search incl. injection attempts, sorting, paging, stats, 8 parallel creates, method handling), then reset the DB. The script is not kept in the repo. The key does not appear in any client bundle.
- Not committed. Not done yet: `/api/simulator/*` (B4), swapping hooks to the API (B6), realtime (B5).

## 2026-12-17: B8 delivered (Person 1): inventory types, forecast math, fixtures and hooks
- Added `src/types/inventory.ts`, `src/lib/inventory/` (`catalog`, `schemas`, `forecast`, `queries`, `fixtures`, `fixture-store`, `client`) and `src/hooks/inventory/` with final signatures (TASKS 9.4 and 9.5). Persons 2 and 3 can build Checkpoint 2 screens on fixtures now; B14 swaps the internals to the API without signature changes.
- Additive Checkpoint 1 changes: `productId: string | null` on `Shipment`, optional `productId` on `CreateShipmentInput` and its schema; the shipment fixture store gained `observeShipments` so the inventory store reacts to delays, deliveries and new shipments; `subscribeToChanges` now covers both stores. Existing signatures are unchanged.
- Forecast: 7-day moving average over 30 days of history, 14-day horizon and cover, 24 h safety; risk by hours to stockout (<=48 critical, <=120 high, <=336 watch). Verified against worked examples A, B and C plus edge cases.
- Decision: seed baseline cover is 15 to 30 days, because anything under 14 days is `watch` by definition. Decision: delays and deliveries are always logged as forecast events, movement and creation only on a risk change (new reason `shipment_moved`).
- Known demo caveat: a delayed shipment keeps moving and its ETA shrinks while the stock snapshot does not, so risk can ease again before delivery.
- Checks: lint, typecheck and build clean. Throwaway scripts (not kept in the repo): forecast math 17/17, inventory store 22 groups (6 runs), hooks in jsdom 10/10, Checkpoint 1 store regression 18/18. No test runner exists yet in the repo.
- Not committed.

## 2026-12-17: Checkpoint 2 planned (docs only)
- Checkpoint 2 revealed: predict inventory shortages and recommend restocking, extending Checkpoint 1 without rebuilding. Recorded in `CHECKPOINTS.md` (official requirement plus the team's requirement list), `PRD.md` (features, key concepts, workflow, routes), `TASKS.md` section 9 and `DESIGN.md`. No code written.
- `TASKS.md` section 9: how it fits together, forecast rules with three worked examples, task checklists B8 to B15 (Person 1), D7 to D13 (Person 2) and T7 to T13 (Person 3), shared types (`src/types/inventory.ts`), hooks and write calls, API contracts, file ownership, milestones M4 to M7, acceptance criteria and a 9-step end-to-end demo.
- Decisions: reference data (branches, products, supply hub) is code constants, not tables; forecasts, risk and recommendations are computed on every read from live inventory and live shipments, so a delayed, delivered or created shipment is reflected automatically and Realtime only triggers a refetch; restock shipments are ordinary Checkpoint 1 shipments hub to branch with a new nullable `productId`; a database trigger adds stock once on delivery; approval is only through `POST /api/restock/approvals` and stops double approval with a 409; a demand spike rewrites the last 3 days of consumption so the 7-day average rises; the seed includes a delay-sensitive pair because shipment ETAs are hours while stockouts are days.
- Additive changes to Checkpoint 1: `productId` on `Shipment` (nullable) and `CreateShipmentInput` (optional); new tables use no foreign keys to `shipments` so `reset_demo_data()` keeps working. Routes `/inventory`, `/inventory/[branchId]/[productId]` and `/restock` are new; no Checkpoint 1 route changes.
- `DESIGN.md`: colour is now reserved for shipment status and stock risk; added risk presentation (labels, icons, proposed colours), inventory and restock screen patterns, forecast chart rules and the approval dialog copy.
- Fixed stale reference: the landing image is now `design-references/hero.png` (renamed from `herooo.png`); updated `DESIGN.md` and `AGENTS.md`.
- Still open from before: dark mode, confirmation of status and risk colours, B2 to B7, and all frontend tasks.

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
- Integrated the full shipment tracker: wired dashboard and list to shared data, made map playback operate on the same shipments, added simulator controls, saved demo state for reloads, and enabled shipment API/Realtime when configured. Merged latest main backend and corrected Tailwind compilation with PostCSS and local Geist fonts. Supabase cross-device testing awaits local project credentials.
- T6: Added map tile retry and empty-map recovery, simulator loading and error states, and safer delay selection. Render checks and production build passed. Exact viewport browser checks remain open.
- T11: Added the recent forecast changes feed on /restock with loading, empty and retry states. Verified newest-first fixture updates after a simulated demand increase.
- T7: Added recommendations above forecast changes on /restock, with risk labels, stock and order details, and server-provided reasons. Tested ordering and demand updates in demo mode.
