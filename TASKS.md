# Tasks and Ownership — Checkpoint 1: Shipment Tracker, Checkpoint 2: Inventory Forecasting

Source of truth for requirements: `PRD.md` and `CHECKPOINTS.md`. Sections 1 to 8 plan Checkpoint 1; **section 9 plans Checkpoint 2**, which extends it. Status of each task is its checkbox.
Update only your own checkboxes. Tick a box only after the task is verified (see Acceptance).

| | Person 1 | Person 2 | Person 3 |
| --- | --- | --- | --- |
| Name | _TBD_ | _TBD_ | _TBD_ |
| Role | Backend and Core | Frontend Dashboard | Frontend Tracking |

## 1. Rules for everyone
- One owner per file. Never edit a file outside your ownership; ask the owner (or open a short note in `CHANGELOG.md`).
- Both frontends follow `DESIGN.md` and the `frontend-design` skill (`.claude/skills/frontend-design/`) for every UI task, and open the relevant reference image in `design-references/` (`hero.png` for the landing page, `dashbord.jpg` for the dashboard) before building a screen. References are inspiration, not copies. No page-specific colours, radii or fonts; use tokens from `globals.css` and `src/components/ui/`. Colour is reserved for shipment status and stock risk level; everything else is neutral.
- Frontends import data only through the hooks and types in section 4 and 5. They never call Supabase directly and never hand-write `fetch` URLs.
- Add shadcn components only with `npx shadcn@latest add <name>`; do not hand-edit `src/components/ui/**`. Tell the team when you add one.
- New npm packages: tell the team first, since `package.json` is shared.
- Do not build anything outside the revealed checkpoints (1 and 2). Checkpoint 2 extends Checkpoint 1: do not rewrite working Checkpoint 1 code; the only changes to it are the additive ones listed in section 9.
- No test runner is installed. Verify with `npm run lint`, `npm run typecheck`, `npm run build`, curl for APIs and the manual checks below. Adding a test runner needs team agreement.

## 2. Ownership map

### Person 1 — Backend and Core
```
src/types/shipment.ts            shared types (section 4)
src/lib/shipments/               zod schemas, service (DB access), ETA logic, API client, fixtures
src/lib/simulator/               tick, delay, seed, demo-data
src/lib/realtime/                Supabase Realtime subscription helpers
src/lib/supabase/  src/lib/env.ts
src/hooks/shipments/             useShipments, useShipment, useShipmentEvents, useShipmentStats
src/app/api/**                   all route handlers
supabase/**                      migrations, seed notes
.env.example   vercel / deployment config
-- Checkpoint 2 (section 9) --
src/types/inventory.ts           inventory and forecast types
src/lib/inventory/               catalog, forecast (pure), service, schemas, client, fixtures, recalculation
src/lib/simulator/               + inventory seed and demand spike
src/hooks/inventory/             forecast, summary, recommendations, approvals, events hooks
src/app/api/inventory/**  src/app/api/restock/**  src/app/api/simulator/inventory-seed/**  src/app/api/simulator/demand-spike/**
supabase/migrations/             new inventory migration
(also edits its own Checkpoint 1 files for the additive changes in 9.4 and 9.6)
```

### Person 2 — Frontend Dashboard
- Visual update checked on all three existing routes. Desktop and tablet layouts were reviewed and 375px mobile viewport widths matched the document widths. Live-data acceptance still awaits B0.
- D0 implementation checks passed. Person 3's T0 token review is pending before dashboard page work.
- Person 2 built the shell, shared components, overview and list views, and static landing page. Live data and end-to-end list checks await B0. Responsive browser acceptance and T0 review remain open.
```
src/app/layout.tsx  src/app/globals.css  DESIGN.md      root layout (html, body, providers only), design tokens (owner of the design rules)
src/app/page.tsx                                         Landing  "/"   (public; replaces the placeholder)
src/components/landing/**        landing nav, hero, product preview, features, footer
src/app/(dashboard)/layout.tsx                           dashboard shell with sidebar (never used by "/")
src/app/(dashboard)/dashboard/page.tsx                   Overview  "/dashboard"
src/app/(dashboard)/shipments/page.tsx                   Shipment list  "/shipments"
src/components/layout/**         sidebar, header, nav-items.ts
src/components/dashboard/**      stat cards, charts
src/components/shipment-list/**  table, search, filters
src/components/shared/**         StatusBadge, EtaText, EmptyState (used by Person 3 too)
-- Checkpoint 2 (section 9) --
src/app/(dashboard)/inventory/page.tsx                   Inventory dashboard  "/inventory"
src/app/(dashboard)/inventory/[branchId]/[productId]/page.tsx   Item forecast detail
src/components/inventory/**      summary cards, risk chart, forecast charts, stock table, filters
src/components/shared/risk-badge.tsx                     RiskBadge (used by Person 3 too)
src/components/layout/nav-items.ts                       adds Inventory and Restock items
```

### Person 3 — Frontend Tracking
```
src/app/(dashboard)/map/page.tsx                         "/map"
src/app/(dashboard)/shipments/new/page.tsx               "/shipments/new"
src/app/(dashboard)/shipments/[id]/page.tsx              "/shipments/:id"
src/app/(dashboard)/simulator/page.tsx                   "/simulator"
src/components/map/**            Leaflet map, markers, popups
src/components/shipment-detail/**  summary, timeline
src/components/shipment-form/**  create form
src/components/simulator/**      controls
-- Checkpoint 2 (section 9) --
src/app/(dashboard)/restock/page.tsx                     Restock  "/restock"
src/app/(dashboard)/simulator/page.tsx                   extended with inventory seed and demand spike controls
src/components/restock/**        recommendations, approval dialog, risk alerts, approvals history, forecast activity feed
src/components/simulator/**      inventory seed and demand spike controls
```

### Shared, edit only by agreement
`package.json`, `package-lock.json`, `AGENTS.md`, `CLAUDE.md`, `components.json`, `src/components/ui/**`,
`CHECKPOINTS.md`, `PRD.md`. `CHANGELOG.md`: everyone appends their own lines, no rewriting others'.

## 3. Task checklists
Checkpoint 1. The Checkpoint 2 checklists are in section 9.3.

### Person 1 — Backend and Core
- [x] **B0** Create `src/types/shipment.ts`, zod schemas and `fixtures.ts` exactly as in sections 4 and 5. Create the hooks backed by fixtures with the final signatures so the frontends can start. *(blocks P2, P3)* Done and verified, see `CHANGELOG.md`. Demo data uses a shared store saved per browser tab. Configured shipment clients use the Supabase API.
- [x] **B1** Supabase project, migration for `shipments` and `shipment_events`, RLS (anon read, writes only via server), Realtime enabled on both tables. Applied and verified on the real project (`supabase/migrations/`, steps in `supabase/README.md`). Teammates still need their own `.env.local`.
- [x] **B2** `GET/POST /api/shipments`, `GET /api/shipments/[id]`, `GET /api/shipments/[id]/events`, `GET /api/stats`. Validate with zod, use the error format in section 5.
- [x] **B3** ETA logic: great-circle distance, fixed average speed, `eta = now + remaining time + delayMinutes`. Computed on the server only. *(Done in B0 as `eta.ts`; `POST /api/shipments` uses it since B2. B4 uses it again when the simulator moves or delays a shipment.)*
- [x] **B4** Simulator: `tick`, `delay`, `seed`, `reset`, demo data of Dunder Mifflin branches (e.g. Scranton, Utica, Nashua, Stamford, Albany, Buffalo, Akron). Every change writes a `shipment_events` row.
- [x] **B5** Realtime: hooks subscribe to `shipments` and `shipment_events` and update data live; clean up on unmount. Done: one shared Supabase channel (`src/lib/realtime/changes.ts`) on `shipments`, `shipment_events` and the four inventory tables, plus a refetch on connect, on tab focus, after this tab's own writes and a 30 s heartbeat. Verified in jsdom against the real project (a delay reached the screen by itself within about 10 s; refetches stop after unmount). Not yet checked by hand on two physical devices.
- [x] **B6** Swap hook internals from fixtures to the real API with no signature change. Done: `src/lib/shipments/client.ts` and `src/lib/inventory/client.ts` call `/api/*`; they fall back to fixtures only when Supabase is not configured or `NEXT_PUBLIC_DATA_SOURCE=fixtures` (`src/lib/data-source.ts`).
- [ ] **B7** Integration test across all three roles, Vercel deploy, env vars set, `.env.example` current.

### Person 2 — Frontend Dashboard
- [x] **D0** Apply the shared design rules from `DESIGN.md` to `globals.css`: Geist, primary `#171717`, background `#FFFFFF`, sidebar `#F7F7F7`, border `#E5E5E5`, muted text `#737373`, `--radius: 0.5rem`, grey `--chart-*` ramp, and the four `--status-*` colours (confirm the proposed values, check badge contrast). Record any change in `DESIGN.md`. Person 3 reviews before M1.
- [x] **D1** Dashboard shell in `(dashboard)/layout.tsx`: sidebar (`nav-items.ts` from section 6), header, responsive mobile sheet. Active route rule: an item is active when the path equals its `href` or starts with `href + "/"` (so `/shipments/new` and `/shipments/:id` highlight Shipments, `/dashboard` highlights Overview). The root layout stays free of any sidebar.
- [x] **D2** `src/components/shared/`: `StatusBadge`, `EtaText`, `EmptyState`. Deliver early; Person 3 depends on them.
- [x] **D3** Overview page at `/dashboard`: stat cards (total, active, delayed, on-time rate, average delay) from `useShipmentStats`.
- [x] **D4** Overview charts with the shadcn `chart` wrapper (Recharts): shipments by status, created vs delivered for 7 days.
- [x] **D5** Shipment list: table with reference, status, origin, destination, ETA; text search, status filter, sort, pagination; row links to `/shipments/:id`; "New shipment" button links to `/shipments/new`.
- [ ] **D6** Loading (Skeleton), empty and error states on every dashboard page you own; responsive check at 375, 768 and 1280 px.
- [x] **L1** Landing design plan with the `frontend-design` skill: short layout and motion plan (ASCII wireframe, hero and preview composition), reviewed against the Dub-inspired landing reference and `DESIGN.md`, recorded in the "Landing page" section of `DESIGN.md`. Palette and type are already fixed by the shared rules. *(after D0)*
- [x] **L2** `src/app/page.tsx` plus `src/components/landing/`: minimal nav (wordmark, an optional "Features" anchor, "Launch Dashboard" button to `/dashboard`). No dashboard sidebar or layout. Page metadata (title, description).
- [x] **L3** Hero: strong headline, one or two sentences of description, primary "Launch Dashboard" button to `/dashboard`.
- [x] **L4** Large product preview of shipment tracking and analytics, built from static sample data kept inside `src/components/landing/`. No Supabase, API, hooks or Leaflet on this page (use a drawn route, not a live map). Reuse `StatusBadge` and the shadcn chart wrapper. Mark the data as sample data.
- [x] **L5** Feature section with three items only: real-time tracking, shipment visibility, analytics. Optional one-line footer. No pricing, testimonials, logos, FAQ or repeated call-to-action banner.
- [ ] **L6** Motion and polish: one subtle orchestrated entrance, no per-section fade-ins; CSS only, no new animation package; respects `prefers-reduced-motion`; responsive at 375, 768 and 1280 px; visible keyboard focus; one `h1`; black primary button on a white page.

### Person 3 — Frontend Tracking
- [x] **T0** Review the tokens applied in D0 against `DESIGN.md` and the reference images.
- [ ] **T1** (shared demo and configured API modes connected; live database verification pending) `/map`: Leaflet + OpenStreetMap, client-only (`next/dynamic`, `ssr: false`), one marker per shipment coloured and iconed by status, popup with reference, route and ETA, link to details; moves live with no refresh.
- [x] **T2** `/shipments/[id]`: summary (status, origin, destination, ETA, delay, progress), small route map, 404 state for unknown id.
- [x] **T3** Tracking history timeline from `useShipmentEvents`, newest first, updates live.
- [x] **T4** `/shipments/new`: form (cargo, quantity, origin, destination) with zod validation and field errors, calls `createShipment`, toast, redirect to `/shipments/:id`. Origin and destination chosen from a preset list of demo branches (from `src/lib/simulator/demo-data.ts`, exported by P1).
- [x] **T5** `/simulator`: buttons for seed, one tick, inject delay, reset (confirm dialog); auto-run toggle that calls `tick` every 3 s while the page is open; shows last result and errors.
- [ ] **T6** Loading, empty and error states verified with rendered-state checks. Browser checks at 375, 768 and 1280 px remain pending.

## 4. Shared TypeScript types (owner: Person 1, file `src/types/shipment.ts`)
Changes need agreement from all three.
```ts
export type ShipmentStatus = "pending" | "in_transit" | "delayed" | "delivered";
export type ShipmentEventType =
  "created" | "departed" | "moved" | "delayed" | "resumed" | "delivered";

export interface GeoPoint { lat: number; lng: number }
export interface Place extends GeoPoint { name: string }

export interface Shipment {
  id: string;                 // uuid
  reference: string;          // "DM-1001", server generated
  cargo: string;              // e.g. "Copy paper, A4"
  quantityCases: number;
  status: ShipmentStatus;
  origin: Place;
  destination: Place;
  currentLocation: GeoPoint;  // equals origin while pending
  progress: number;           // 0..1
  delayMinutes: number;       // total delay so far, >= 0
  eta: string;                // ISO 8601, server computed
  createdAt: string;
  updatedAt: string;
  deliveredAt: string | null;
  productId: string | null;   // Checkpoint 2: product restocked by this shipment, null for manual shipments
}

export interface ShipmentEvent {
  id: string;
  shipmentId: string;
  type: ShipmentEventType;
  status: ShipmentStatus;
  location: GeoPoint;
  message: string;            // human readable, e.g. "Delayed 60 min: traffic"
  createdAt: string;
}

export interface CreateShipmentInput {
  cargo: string;              // 1..80 chars
  quantityCases: number;      // integer 1..10000
  origin: Place;              // lat -90..90, lng -180..180, must differ from destination
  destination: Place;
  productId?: string;         // Checkpoint 2, optional: a known product id (see section 9.4)
}

export interface ShipmentListQuery {
  search?: string;                        // matches reference, origin name, destination name
  status?: ShipmentStatus[];              // sent as comma separated list
  sort?: "eta" | "createdAt";             // default "createdAt"
  order?: "asc" | "desc";                 // default "desc"
  page?: number;                          // default 1
  pageSize?: number;                      // default 20, max 100
}

export interface ShipmentStats {
  total: number;
  active: number;                         // pending + in_transit + delayed
  byStatus: Record<ShipmentStatus, number>;
  onTimeRate: number | null;              // delivered with delayMinutes = 0, 0..1; null if none delivered
  avgDelayMinutes: number;
  last7Days: { date: string; created: number; delivered: number }[]; // "YYYY-MM-DD", oldest first, always 7 items
}

export interface ListMeta { total: number; page: number; pageSize: number }
export interface ApiError { error: { code: ErrorCode; message: string; fields?: Record<string, string> } }
export type ErrorCode = "VALIDATION_ERROR" | "NOT_FOUND" | "CONFLICT" | "INTERNAL";
```

### Hooks (owner: Person 1, `src/hooks/shipments/`)
All return `{ data, isLoading, error, refetch }` and keep `data` live through Realtime. `data` is `undefined` until the first load for the current inputs finishes (`isLoading` is true); `error` is an `Error` or `null`. Import from `@/hooks/shipments`.
```ts
useShipments(query?: ShipmentListQuery)  // data: { items: Shipment[]; meta: ListMeta }; keeps the previous page while a new query loads
useShipment(id: string)                  // data: Shipment | null   (null = loaded, not found)
useShipmentEvents(id: string)            // data: ShipmentEvent[]  (newest first); error.code NOT_FOUND for an unknown id
useShipmentStats()                       // data: ShipmentStats
```
Write calls (plain async functions in `src/lib/shipments/client.ts`):
```ts
createShipment(input: CreateShipmentInput): Promise<Shipment>
simulator.seed(count?: number): Promise<{ created: number }>
simulator.tick(): Promise<{ updated: number; delayed: number; delivered: number }>
simulator.delay(opts?: { shipmentId?: string; minutes?: number }): Promise<Shipment>
simulator.reset(): Promise<{ deleted: number }>
```
They throw `ApiClientError` (extends `Error`; `message` is the API message, plus `code: ErrorCode` and optional `fields` for field-level form errors, keys like `cargo`, `quantityCases`, `destination`, `origin.lat`). Import it, the write functions and `simulator` from `@/lib/shipments/client`. Demo branches for the create form: `DEMO_BRANCHES` from `@/lib/simulator/demo-data`.

## 5. API contracts (owner: Person 1)
Success: `{ "data": ... }`. Lists: `{ "data": Shipment[], "meta": ListMeta }`. Failure: `ApiError` with the status below.
Errors: `VALIDATION_ERROR` 400 (with `fields`), `NOT_FOUND` 404, `CONFLICT` 409, `INTERNAL` 500.

| Method and path | Request | Success response |
| --- | --- | --- |
| `GET /api/shipments` | query: `ShipmentListQuery` | 200 `{ data: Shipment[], meta }` |
| `POST /api/shipments` | body: `CreateShipmentInput` | 201 `{ data: Shipment }` (status `pending`, `created` event written) |
| `GET /api/shipments/:id` | none | 200 `{ data: Shipment }`, 404 if unknown |
| `GET /api/shipments/:id/events` | none | 200 `{ data: ShipmentEvent[] }` newest first, 404 if unknown shipment |
| `GET /api/stats` | none | 200 `{ data: ShipmentStats }` |
| `POST /api/simulator/seed` | `{ count?: number }` 1..20, default 8 | 201 `{ data: { created } }` |
| `POST /api/simulator/tick` | none | 200 `{ data: { updated, delayed, delivered } }`; no active shipments gives zeros |
| `POST /api/simulator/delay` | `{ shipmentId?: string; minutes?: number }` minutes 15..480, default 60. No id picks a random active one | 200 `{ data: Shipment }`; 409 if nothing to delay, 404 if id unknown |
| `POST /api/simulator/reset` | none | 200 `{ data: { deleted } }` |

Tick rules (P1 may tune numbers): `pending` becomes `in_transit` and writes `departed`; in transit shipments advance along the origin to destination line; about 10% chance per tick to become `delayed` (adds minutes, writes `delayed`); delayed shipments resume after a few ticks (`resumed`); at `progress >= 1` the status is `delivered` (`delivered`). Every location or status change writes one event. The server runs no background loop (Vercel is serverless); ticks are driven by the simulator page.

Database (P1): `shipments` and `shipment_events` mirror the types above in snake_case; indexes on `status`, `created_at` and `shipment_events(shipment_id, created_at)`. RLS: anon may `select`; inserts and updates go through API routes using the service role key (server only).

## 6. Fixed routes and navigation
Agreed now so nobody blocks on anyone. `nav-items.ts` (P2) lists exactly the rows that have a label (Checkpoint 2 adds Inventory and Restock; all Checkpoint 1 routes are unchanged):

| Label | Route | Owner |
| --- | --- | --- |
| (no nav item) Landing, public | `/` | P2 |
| Overview | `/dashboard` | P2 |
| Shipments | `/shipments` | P2 |
| Map | `/map` | P3 |
| Simulator | `/simulator` | P3 |
| (no nav item) New shipment | `/shipments/new` | P3 |
| (no nav item) Shipment details | `/shipments/[id]` | P3 |
| Inventory (Checkpoint 2) | `/inventory` | P2 |
| (no nav item) Item forecast detail (Checkpoint 2) | `/inventory/[branchId]/[productId]` | P2 |
| Restock (Checkpoint 2) | `/restock` | P3 |

Layout split: `src/app/page.tsx` sits outside the `(dashboard)` route group, so `/` never gets the sidebar shell. Every other route above lives inside `(dashboard)` and shares its layout. The only changes from the first plan are Overview moving from `/` to `/dashboard` and the new landing page at `/`; all other routes are unchanged. The only entry point from `/` into the app is the "Launch Dashboard" button (`/dashboard`).

## 7. Dependencies and milestones
```
M0  B0 (types, schemas, fixtures, hooks on fixtures)   D0 design tokens + T0 review   D2 shared components
      ↓ unblocks P2 and P3 to build against fixtures
M1  B1, B2, B3 real data    D1, D3, D5    T1, T2, T4
M2  B4, B5 simulator + realtime    D4, L1-L5 (landing, static, needs only D0 + D2)    T3, T5
M3  B6 swap to real API    D6, L6, T6    B7 integration + deploy
```
| Needs | From | For |
| --- | --- | --- |
| Types, hooks, fixtures (B0) | P1 | all frontend work |
| `StatusBadge`, `EtaText`, `EmptyState` (D2) | P2 | T1, T2, T3 |
| Design tokens and status colours applied in `globals.css` (D0) | P2, reviewed by P3 | all UI, including the landing page (L1) |
| Nothing from P1 or P3 | | The landing page (L1-L6) uses only static data, `StatusBadge` and the chart wrapper, so it never waits on the backend |
| Demo branches list `demo-data.ts` (B4) | P1 | T4, T5 (use a temporary local list until then) |
| Working simulator and Realtime (B4, B5) | P1 | T1, T3, T5 live behaviour |

Status presentation (colour, icon, label per status) is defined once in `DESIGN.md` and used by badges, charts and map markers alike.

## 8. Acceptance and testing

### Per task (everyone)
`npm run lint`, `npm run typecheck`, `npm run build` all pass; the feature works in the browser at 375, 768 and 1280 px; loading, empty and error states exist; no console errors; earlier features still work.

### Person 1
- Each endpoint checked with curl for success, validation failure (400), unknown id (404) and the 409 delay case.
- A shipment created via `POST` appears in the Supabase table and has a `created` event; data survives a server restart.
- After `seed` then repeated `tick`, shipments reach `delivered`; `progress` never exceeds 1; ETA grows when a delay is injected.
- Two browser tabs: a change made in one shows in the other without refresh (Realtime).
- No service role key in client bundles or git; deployed Vercel URL passes the end-to-end check below.

### Person 2
- Overview cards and charts match the numbers from `GET /api/stats` and update live while the simulator runs.
- List: search by reference and by city, each status filter, sorting and pagination give correct rows; empty result shows an empty state.
- Layout works with keyboard navigation, shows the active nav item and collapses on mobile.
- `globals.css` matches the shared design rules in `DESIGN.md`; the sidebar, list, cards and charts use only those tokens, with 6 to 8px radii, thin neutral borders, no gradients and no heavy shadows. Colour appears only for shipment status (and errors).
- Charts: created vs delivered is monochrome; shipments by status uses the status colours.
- Sidebar links go to `/dashboard`, `/shipments`, `/map` and `/simulator`; the active item is correct on each, including `/shipments/new` and `/shipments/:id` (Shipments active, Overview not).
- Landing page (`/`): "Launch Dashboard" in the nav and hero opens `/dashboard`; no sidebar or dashboard layout is rendered on `/`; the browser network tab shows no Supabase or `/api` calls on `/`; `/` builds as a static page.
- Landing content: hero with headline and short description, a large tracking-and-analytics preview, three features and nothing else; no invented statistics, customer logos or testimonials; preview data is labelled as sample.
- Landing quality: no horizontal scroll at 375 px; keyboard focus visible; with reduced motion on there is no animation; one `h1`; text contrast at least 4.5:1; the page follows `DESIGN.md` and the landing reference (centred hero, black CTA, white background, generous whitespace) and has no generic logistics imagery, gradient washes or identical card grids.

### Person 3
- Map shows every shipment, markers move without refresh, popup links to details, map renders correctly after navigating away and back (no SSR or double-init errors).
- Details page shows correct fields and a live timeline in newest-first order; unknown id shows a not-found state.
- Create form rejects empty cargo, quantity below 1 or non-integer, and identical origin and destination with field-level messages; a valid submit lands on the new shipment's page.
- Simulator buttons each work, errors (such as nothing to delay) are shown readably, auto-run stops when the page is left.

### Checkpoint 1 end-to-end (all, in M3)
1. Open the deployed app on two devices. `/` shows the landing page without a sidebar; "Launch Dashboard" opens `/dashboard`.
2. Seed on `/simulator`, create a shipment on `/shipments/new`; it appears in the list and on the map on both devices.
3. Turn on auto-run: markers move, statuses change, dashboard numbers and charts update on both devices without refresh.
4. Inject a delay: the status turns delayed and the ETA moves later on the list, map and details page.
5. Open a shipment: its timeline lists every event so far.
6. Reload: all data is still there.

## 9. Checkpoint 2 — Inventory forecasting and restocking

Source: `CHECKPOINTS.md` and `PRD.md`. Extends Checkpoint 1; nothing from it is rebuilt. Same owners and the same rules as sections 1 to 8. Nothing here is built yet.

### 9.1 How it fits together
- **Reference data is code, not tables.** 7 branches, 6 products and the supply hub live in `src/lib/inventory/catalog.ts`. Branches reuse `DEMO_BRANCHES`; products reuse `DEMO_CARGO`. The unit is cases, the same as shipments.
- **Stored:** `inventory_levels` (on hand per branch and product), `daily_consumption` (30 days of history), `restock_approvals` (what a person approved), `forecast_events` (activity log).
- **Computed on every read, never stored:** average demand, days of cover, stockout date, risk, incoming shipments and the recommendation. So when a shipment is delayed, delivered or created, the next read is already correct. Realtime tells open screens to refetch.
- **Restocks are ordinary Checkpoint 1 shipments** from the supply hub to the branch with `productId` set. They appear in the shipment list, map, details and simulator like any other shipment.
- **Delivery adds stock.** When a shipment with a `productId` and a branch destination becomes `delivered`, a database trigger adds its quantity to that branch's on-hand stock, once.
- **Human approval is mandatory.** Nothing creates a restock shipment except `POST /api/restock/approvals`, which runs only when a person clicks Approve.

### 9.2 Forecast rules (Person 1, `src/lib/inventory/forecast.ts`, pure functions)
All numbers are constants at the top of that file; change them there only.

| Item | Rule |
| --- | --- |
| As of | Now (server time). Days are UTC dates; history is the 30 days up to yesterday |
| Average daily demand | 7-day moving average: the mean of the last 7 days of consumption |
| Days of cover | `onHand / averageDailyDemand`; `null` when demand is 0 |
| Incoming | Shipments with this `productId` and this branch as destination that are `pending`, `in_transit` or `delayed`. Each adds its quantity at its ETA |
| Timeline | Stock starts at `onHand` and falls continuously by the average demand per day. Stock never goes below 0; unmet demand is lost |
| Stockout | The first moment within 14 days where the timeline reaches 0, counting incoming arrivals. `null` if none |
| Risk | Hours until stockout: 48 or less `critical`, 120 or less `high`, 336 (14 days) or less `watch`, otherwise `ok`. Stock already at 0 is `critical` |
| Recommendation | Only when risk is not `ok` and demand is above 0 |
| Transit time | Supply hub to branch, from the Checkpoint 1 ETA function at progress 0 |
| Order by | Stockout minus transit time minus 24 hours of safety. If that is already past, `orderNow` is true |
| Expected arrival | Now plus transit time when ordering now, otherwise order by plus transit time |
| Quantity | `(average demand × 14 days target cover) − projected stock at expected arrival`, rounded up to the next 10, at least 10 and at most 10,000 |
| Projection | 15 daily points (day 0 to day 14) from the same timeline |

Worked examples (average demand 40 per day, on hand 100, transit time 4 h). Use them as test cases:
- **A, no incoming:** 100 / 40 = 2.5 days = 60 h to stockout, so `high`. Order by = 60 − 4 − 24 = 32 h from now. Arrival at 36 h; projected stock then = 100 − 40 × 1.5 = 40. Quantity = 40 × 14 − 40 = **520**.
- **B, 200 cases arriving at +24 h:** stock at 24 h = 60, plus 200 = 260, which lasts 6.5 more days (156 h). Stockout at +180 h (7.5 days), so `watch`.
- **C, the same shipment delayed to +72 h:** stock reaches 0 at +60 h, before it arrives. Stockout at +60 h, so `high`, and that shipment has `arrivesBeforeStockout: false`.

### 9.3 Task checklists

#### Person 1 — Backend, database, forecasting, restock logic, integration
- [x] **B8** `src/types/inventory.ts` (section 9.4), additive `productId` on the shipment types, Zod schemas, `catalog.ts`, pure forecast functions (9.2) checked against examples A to C, fixtures (baseline plus the scenario in B12), in-memory store and the hooks and write functions of 9.5 on fixtures with final signatures. *(blocks P2, P3)*
- [x] **B9** New migration (do not edit the old one): `inventory_levels`, `daily_consumption`, `restock_approvals`, `forecast_events`; `shipments.product_id` and `shipments.destination_branch_id` (nullable); delivery trigger that adds stock once; read-only RLS; Realtime on the new tables; `reset_demo_data()` also clears approvals and forecast events. No foreign keys to `shipments`, so the Checkpoint 1 reset keeps working.
- [x] **B10** Read APIs: forecasts (list and detail), summary, forecast events (9.6). Forecast is computed per request from DB rows plus live shipments.
- [x] **B11** `POST` and `GET /api/restock/approvals`. Approve creates the shipment through the same service as `POST /api/shipments`, writes the approval row and a forecast event. Reject with 409 when no restock is recommended any more.
- [x] **B12** Simulator: `inventory-seed` and `demand-spike`. Seed is deterministic and idempotent (it also removes earlier restock shipments): 30 days of history, baseline stock covering 15 to 30 days (under 14 days would already be `watch`), plus a fixed scenario: Buffalo and Copy paper, A4 `critical`; Akron and Cardstock `high`; Nashua and Envelopes `watch`; Utica and Copy paper, Letter is the **delay-sensitive pair**: one in-transit restock shipment arrives about 2 h before stock would run out (`ok`), so a delay of 3 h or more makes it `critical`.
- [x] **B13** Automatic recalculation: after a delay, a tick that delays or delivers, a shipment create, an approval, a spike or a seed, recompute the affected branch and product pairs, compare with `inventory_levels.last_risk`, store the new risk and write a `forecast_events` row (with before and after risk). Logging rules (as built in the B8 fixture store): delays, deliveries, approvals and spikes are always logged ("risk stays X" when unchanged); shipment creation and movement (`shipment_moved`) are logged only when the risk changes; seed logs the non-`ok` pairs. Verify the delivery trigger adds stock exactly once.
- [x] **B14** `subscribeToChanges` also listens to the four new tables; swap the inventory client from fixtures to the API with no signature change. Tell P2 and P3.
- [ ] **B15** Integration test across all three roles, Checkpoint 1 regression, deploy, `.env.example` and docs current.

#### Person 2 — Inventory dashboard, tables and charts
- [ ] **D7** Risk tokens (`--risk-*`) in `globals.css`, confirm the proposed values in `DESIGN.md`, and `RiskBadge` in `src/components/shared/`. Deliver early; Person 3 depends on it. Person 3 reviews.
- [ ] **D8** Sidebar: add **Inventory** and **Restock** to `nav-items.ts` (routes in section 6). The Restock item shows a count badge of `critical` plus `high` from `useInventorySummary`. Active-route rule unchanged.
- [ ] **D9** `/inventory` summary cards: items tracked, critical, high risk, open recommendations, next stockout (from `InventorySummary`).
- [ ] **D10** `/inventory` chart: stock risk by branch (stacked bars by risk level, built from `useStockForecasts`).
- [ ] **D11** `/inventory` table by branch and product: columns branch, product, on hand, average daily demand, days of cover, predicted stockout, risk, incoming count. Filters for branch, product and risk, sort by risk or stockout, row opens the detail page.
- [ ] **D12** `/inventory/[branchId]/[productId]`: key numbers, `RiskBadge`, incoming shipments table (ETA with `EtaText`, "arrives after stockout" marker, link to `/shipments/:id`), and two charts: daily consumption with the 7-day average (30 days), and projected stock for 14 days with incoming arrivals and the stockout date marked. "Review restock" link to `/restock`. Unknown ids give a not-found state.
- [ ] **D13** Loading, empty ("No inventory data yet", pointing to the Simulator) and error states; responsive at 375, 768 and 1280 px; check against `DESIGN.md`.

#### Person 3 — Restock recommendations, risk alerts, simulator and approval UI
- [x] **T7** `/restock`: recommendations list from `useRestockRecommendations`: branch, product, `RiskBadge`, on hand, days of cover, predicted stockout, recommended quantity, order by (or "Order now") and the server's reason. Live.
- [ ] **T8** Approval dialog: shows the recommendation, quantity input prefilled and editable (whole number 1 to 10,000, field-level errors), primary "Approve restock", "Cancel". Calls `approveRestock`, toast "Restock approved" with a link to `/shipments/:id`. A 409 or any other error is shown readably in the dialog. No auto-approval anywhere.
- [ ] **T9** Risk alerts on `/restock`: one row per `critical` or `high` item with the predicted stockout and, when an incoming shipment is delayed or arrives after the stockout, a cause line naming it. Empty state when nothing is at risk.
- [ ] **T10** Approvals history table (`useRestockApprovals`), newest first, linking to the shipment.
- [x] **T11** Recent forecast changes feed (`useForecastEvents`), live in demo mode, on `/restock`. Cross-device delivery depends on B14.
- [ ] **T12** `/simulator` additions: "Seed inventory" and "Simulate demand increase" (optional branch and product, multiplier 1.5 to 5), results and errors shown. Existing Checkpoint 1 controls untouched.
- [ ] **T13** Loading, empty and error states; responsive at 375, 768 and 1280 px; check against `DESIGN.md`.

### 9.4 Shared types
Owner: Person 1. New file `src/types/inventory.ts`. Changes need agreement from all three.
```ts
import type { ShipmentStatus } from "@/types/shipment";

export type RiskLevel = "ok" | "watch" | "high" | "critical";

export interface Branch { id: string; name: string; lat: number; lng: number }
// ids: "scranton" | "utica" | "nashua" | "stamford" | "albany" | "buffalo" | "akron"; name matches DEMO_BRANCHES
export interface Product { id: string; name: string }
// ids: "copy-a4" | "copy-letter" | "cardstock" | "envelopes" | "recycled-letter" | "legal-pads"; all counted in cases

export interface DailyConsumption {
  date: string;                          // "YYYY-MM-DD" (UTC)
  quantity: number;                      // cases used that day
  movingAverage7: number | null;         // mean of this day and the 6 before; null for the first 6 days
}

export interface IncomingShipment {
  shipmentId: string;
  reference: string;                     // "DM-1012"
  quantityCases: number;
  status: ShipmentStatus;
  eta: string;                           // ISO 8601
  delayMinutes: number;
  arrivesBeforeStockout: boolean;        // true when there is no stockout
}

export interface Recommendation {
  quantityCases: number;
  orderBy: string;                       // ISO 8601; equals "now" when orderNow
  orderNow: boolean;
  expectedArrival: string;               // ISO 8601
  reason: string;                        // plain sentence written by the server
}

export interface StockForecast {
  branchId: string;
  productId: string;
  onHand: number;
  averageDailyDemand: number;            // 7-day moving average, 1 decimal
  daysOfCover: number | null;            // 1 decimal; null when demand is 0
  stockoutAt: string | null;             // ISO 8601, first predicted zero stock within 14 days, counting incoming
  risk: RiskLevel;
  incoming: IncomingShipment[];          // soonest ETA first
  recommendation: Recommendation | null; // null when risk is "ok"
  asOf: string;                          // ISO 8601
}

export interface ProjectionPoint { date: string; projectedStock: number }   // 15 points, day 0 to day 14

export interface StockForecastDetail extends StockForecast {
  history: DailyConsumption[];           // 30 items, oldest first
  projection: ProjectionPoint[];
}

export interface StockForecastQuery {
  branchId?: string;
  productId?: string;
  risk?: RiskLevel[];                    // comma separated in the URL
  sort?: "risk" | "stockoutAt" | "daysOfCover";   // default "risk" (critical first, then soonest stockout)
}

export interface InventorySummary {
  totalItems: number;                    // branch × product pairs with inventory data; 0 when not seeded
  byRisk: Record<RiskLevel, number>;
  openRecommendations: number;
  recommendedQuantity: number;           // sum of recommended cases
  nextStockout: { branchId: string; productId: string; at: string } | null;
}

export interface ApproveRestockInput {
  branchId: string;
  productId: string;
  quantityCases: number;                 // integer 1..10000, may differ from the recommendation
}

export interface RestockApproval {
  id: string;
  branchId: string;
  productId: string;
  quantityCases: number;
  recommendedQuantity: number;
  shipmentId: string;
  shipmentReference: string;
  approvedAt: string;
}

export type ForecastEventReason =
  | "shipment_created" | "shipment_delayed" | "shipment_delivered"
  | "shipment_moved" | "restock_approved" | "demand_spike" | "inventory_seeded";

export interface ForecastEvent {
  id: string;
  branchId: string;
  productId: string;
  shipmentId: string | null;
  reason: ForecastEventReason;
  riskBefore: RiskLevel | null;          // null on the first calculation
  riskAfter: RiskLevel;
  message: string;                       // e.g. "Shipment DM-1012 delayed 3 h: risk ok to critical"
  createdAt: string;
}

export interface DemandSpikeInput { branchId?: string; productId?: string; multiplier?: number }   // 1.5..5, default 2.5; ids both or neither
export interface DemandSpikeResult {
  branchId: string; productId: string; multiplier: number;
  previousAverageDailyDemand: number; averageDailyDemand: number;
}
export interface InventorySeedResult { items: number; historyDays: number; scenarioShipments: number }
```
Additive change to the Checkpoint 1 types (`src/types/shipment.ts`): `Shipment` gains `productId: string | null` (null for manual shipments) and `CreateShipmentInput` gains optional `productId?: string` (a known product id, otherwise 400). Nothing else changes. Branch-level stock effects apply only when `productId` is set and the destination is a catalog branch.

### 9.5 Hooks and write calls
Same behaviour as the shipment hooks: `{ data, isLoading, error, refetch }`, `data` is `undefined` until the first load, live through Realtime. Import from `@/hooks/inventory`.
```ts
useStockForecasts(query?: StockForecastQuery)   // data: StockForecast[]
useStockForecast(branchId: string, productId: string)  // data: StockForecastDetail | null  (null = not found)
useInventorySummary()                            // data: InventorySummary
useRestockRecommendations()                      // data: StockForecast[] with recommendation != null, critical first then soonest orderBy
useRestockApprovals()                            // data: RestockApproval[]  (newest first)
useForecastEvents(limit?: number)                // data: ForecastEvent[]  (newest first, default 20, max 100)
```
Write calls in `src/lib/inventory/client.ts` (throw `ApiClientError`, same as the shipment calls):
```ts
approveRestock(input: ApproveRestockInput): Promise<RestockApproval>
inventorySimulator.seed(): Promise<InventorySeedResult>
inventorySimulator.demandSpike(opts?: DemandSpikeInput): Promise<DemandSpikeResult>
```
Catalog helpers from `@/lib/inventory/catalog`: `BRANCHES`, `PRODUCTS`, `getBranch(id)`, `getProduct(id)`, `SUPPLY_HUB`. Frontends use them for names; they never hard-code branch or product names.

### 9.6 API contracts (owner: Person 1)
Same envelope and error format as section 5. New endpoints only; every Checkpoint 1 endpoint keeps its shape (shipments gain `productId`).

| Method and path | Request | Success response |
| --- | --- | --- |
| `GET /api/inventory/forecasts` | query: `StockForecastQuery` | 200 `{ data: StockForecast[] }`; `[]` when not seeded |
| `GET /api/inventory/forecasts/:branchId/:productId` | none | 200 `{ data: StockForecastDetail }`; 404 for unknown ids or no inventory data |
| `GET /api/inventory/summary` | none | 200 `{ data: InventorySummary }`; zeros when not seeded |
| `GET /api/inventory/events` | query: `limit` 1..100, default 20 | 200 `{ data: ForecastEvent[] }` newest first |
| `GET /api/restock/approvals` | none | 200 `{ data: RestockApproval[] }` newest first |
| `POST /api/restock/approvals` | `ApproveRestockInput` | 201 `{ data: RestockApproval }`; creates a shipment hub to branch with `productId`; 400 invalid or unknown ids, 409 when no restock is recommended for that item (also stops a double approval) |
| `POST /api/simulator/inventory-seed` | none | 201 `{ data: InventorySeedResult }`; replaces all inventory data, idempotent |
| `POST /api/simulator/demand-spike` | `DemandSpikeInput` | 200 `{ data: DemandSpikeResult }`; no ids picks a random item; 409 if inventory is not seeded |

A demand spike multiplies the last 3 days of consumption for the item, so the 7-day average rises. Stock on hand is a snapshot and does not shrink with time.

Side effects added to existing endpoints (no change to their responses): `POST /api/shipments`, `POST /api/simulator/tick` and `POST /api/simulator/delay` trigger recalculation (B13), and a delivered restock shipment adds stock.

Database (new migration): `inventory_levels(branch_id, product_id, on_hand, last_risk, updated_at)` primary key on the first two; `daily_consumption(branch_id, product_id, day, quantity)` primary key on the first three; `restock_approvals(id, branch_id, product_id, quantity_cases, recommended_quantity, shipment_id, shipment_reference, approved_at)`; `forecast_events(id, seq, branch_id, product_id, shipment_id, reason, risk_before, risk_after, message, created_at)` ordered by `created_at desc, seq desc`. RLS: anon read only, writes through API routes with the service role, as in section 5.

### 9.7 Dependencies and milestones
```
M4  B8 (types, catalog, forecast math, fixtures, hooks)      D7 risk tokens + RiskBadge
      ↓ unblocks P2 and P3 to build against fixtures
M5  B9, B10, B11 real data and approvals    D8, D9, D10, D11    T7, T8, T9
M6  B12, B13, B14 simulator, recalculation, realtime + swap    D12, D13    T10, T11, T12, T13
M7  B15 integration, regression, deploy
```
| Needs | From | For |
| --- | --- | --- |
| `src/types/inventory.ts`, catalog, hooks and fixtures (B8) | P1 | all Checkpoint 2 frontend work |
| `RiskBadge` and risk tokens (D7) | P2, reviewed by P3 | T7, T9 and D9 to D12 |
| Real shipment API and Realtime from Checkpoint 1 (B2, B5, B6) | P1 | B11, B13 and the E2E in 9.9; fixtures cover everyone until then |
| `/restock` route (T7) | P3 | the sidebar link (D8) and the "Review restock" link (D12) |
| Seed scenario and spike (B12) | P1 | demo and acceptance for D9 to D12, T9, T12 |

### 9.8 Acceptance and testing
Per task rules from section 8 apply to everyone. Additional checks:

**Person 1**
- Forecast functions reproduce examples A, B and C exactly, plus: demand 0 (no stockout, no recommendation, `daysOfCover` null), on hand 0 (`critical`, stockout now), an arrival exactly at the stockout moment, two incoming shipments, a delivered shipment ignored.
- Each endpoint checked with curl for success, 400, 404 and 409. Approving the same item twice quickly: the second gets 409.
- Delaying the scenario shipment by 3 h or more turns Utica and Copy paper, Letter from `ok` to `critical` and writes one `forecast_events` row with both risks. Delivering it adds exactly its quantity to stock once; further ticks do not add again.
- A demand spike raises the average and lowers days of cover, and writes an event.
- Anon cannot write the new tables; Realtime delivers changes on them to an anon subscriber.
- **Checkpoint 1 regression:** every Checkpoint 1 check in section 8 still passes, `POST /api/simulator/reset` still works, and shipment responses only gained `productId`.

**Person 2**
- Summary cards equal `GET /api/inventory/summary`; the table shows every branch and product pair (42 after seeding) with the right risk; filters, sort and row links work.
- Charts: three points of the 7-day average checked by hand against the history; the projection chart shows incoming arrivals and the stockout date; colour appears only for risk level, everything else neutral.
- `RiskBadge` shows icon, label and colour; the sidebar count updates live when risk changes.
- States, responsive widths and `DESIGN.md` adherence as in section 8.

**Person 3**
- Recommendations are ordered critical first, then soonest order-by, and match the API. Approve dialog rejects blank, 0, 1.5 and values above 10,000 with field messages; a valid approval creates a shipment visible in `/shipments` and on `/map`, and the recommendation disappears or shrinks within a second without refresh.
- A second approval of the same item shows the 409 message readably. Cancel changes nothing. Nothing is ever approved without a click.
- Alerts list exactly the `critical` and `high` items and name a delayed or late incoming shipment as the cause; empty state when none.
- Approvals history and the forecast activity feed update live. Simulator additions show results and errors (for example "Seed inventory first").
- States and responsive widths as in section 8.

### 9.9 Checkpoint 2 end-to-end (all, in M7)
1. On `/simulator` seed inventory. `/inventory` lists 42 rows with at least one each of `critical`, `high` and `watch`.
2. Open one item: 30 days of history with the 7-day average line, and a 14-day projection. Its average daily demand equals the mean of the last 7 bars.
3. `/restock` shows recommendations and alerts, critical first, for the risky items.
4. Simulate a demand increase on a healthy item: its risk worsens within seconds on both devices and a forecast change appears.
5. Delay the scenario shipment (Utica, Copy paper, Letter): the item goes from `ok` to `critical`, the alert names the delayed shipment.
6. Approve a restock for Buffalo and Copy paper, A4: the new shipment appears in `/shipments` and on `/map`, the recommendation shrinks or disappears, the approval is in the history.
7. Run simulator ticks until that shipment is delivered: on-hand stock rises by exactly the approved quantity, risk improves, a "delivered" forecast change is logged.
8. Reload and open a second device: everything persisted and updated live.
9. Run the Checkpoint 1 end-to-end steps from section 8; they still pass.

## 10. Done so far
- [x] **F0** Project foundation (Next.js, shadcn/ui, deps, docs, skills). See `CHANGELOG.md`.
