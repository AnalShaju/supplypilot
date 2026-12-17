# Tasks and Ownership — Checkpoint 1: Shipment Tracker

Source of truth for requirements: `PRD.md` and `CHECKPOINTS.md`. Nothing here is built yet.
Update only your own checkboxes. Tick a box only after the task is verified (see Acceptance).

| | Person 1 | Person 2 | Person 3 |
| --- | --- | --- | --- |
| Name | _TBD_ | _TBD_ | _TBD_ |
| Role | Backend and Core | Frontend Dashboard | Frontend Tracking |

## 1. Rules for everyone
- One owner per file. Never edit a file outside your ownership; ask the owner (or open a short note in `CHANGELOG.md`).
- Both frontends follow `DESIGN.md` and the `frontend-design` skill (`.claude/skills/frontend-design/`) for every UI task, and open the relevant reference image in `design-references/` (`herooo.png` for the landing page, `dashbord.jpg` for the dashboard) before building a screen. References are inspiration, not copies. No page-specific colours, radii or fonts; use tokens from `globals.css` and `src/components/ui/`. Colour is reserved for shipment status; everything else is neutral.
- Frontends import data only through the hooks and types in section 4 and 5. They never call Supabase directly and never hand-write `fetch` URLs.
- Add shadcn components only with `npx shadcn@latest add <name>`; do not hand-edit `src/components/ui/**`. Tell the team when you add one.
- New npm packages: tell the team first, since `package.json` is shared.
- Do not build anything outside Checkpoint 1.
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
```

### Shared, edit only by agreement
`package.json`, `package-lock.json`, `AGENTS.md`, `CLAUDE.md`, `components.json`, `src/components/ui/**`,
`CHECKPOINTS.md`, `PRD.md`. `CHANGELOG.md`: everyone appends their own lines, no rewriting others'.

## 3. Task checklists

### Person 1 — Backend and Core
- [x] **B0** Create `src/types/shipment.ts`, zod schemas and `fixtures.ts` exactly as in sections 4 and 5. Create the hooks backed by fixtures with the final signatures so the frontends can start. *(blocks P2, P3)* Done and verified, see `CHANGELOG.md`. Until B6 the data is an in-memory demo store, per browser tab, not shared across devices.
- [x] **B1** Supabase project, migration for `shipments` and `shipment_events`, RLS (anon read, writes only via server), Realtime enabled on both tables. Applied and verified on the real project (`supabase/migrations/`, steps in `supabase/README.md`). Teammates still need their own `.env.local`.
- [ ] **B2** `GET/POST /api/shipments`, `GET /api/shipments/[id]`, `GET /api/shipments/[id]/events`, `GET /api/stats`. Validate with zod, use the error format in section 5.
- [ ] **B3** ETA logic: great-circle distance, fixed average speed, `eta = now + remaining time + delayMinutes`. Computed on the server only.
- [ ] **B4** Simulator: `tick`, `delay`, `seed`, `reset`, demo data of Dunder Mifflin branches (e.g. Scranton, Utica, Nashua, Stamford, Albany, Buffalo, Akron). Every change writes a `shipment_events` row.
- [ ] **B5** Realtime: hooks subscribe to `shipments` and `shipment_events` and update data live; clean up on unmount.
- [ ] **B6** Swap hook internals from fixtures to the real API with no signature change. Tell P2 and P3.
- [ ] **B7** Integration test across all three roles, Vercel deploy, env vars set, `.env.example` current.

### Person 2 — Frontend Dashboard
- [ ] **D0** Apply the shared design rules from `DESIGN.md` to `globals.css`: Geist, primary `#171717`, background `#FFFFFF`, sidebar `#F7F7F7`, border `#E5E5E5`, muted text `#737373`, `--radius: 0.5rem`, grey `--chart-*` ramp, and the four `--status-*` colours (confirm the proposed values, check badge contrast). Record any change in `DESIGN.md`. Person 3 reviews before M1.
- [ ] **D1** Dashboard shell in `(dashboard)/layout.tsx`: sidebar (`nav-items.ts` from section 6), header, responsive mobile sheet. Active route rule: an item is active when the path equals its `href` or starts with `href + "/"` (so `/shipments/new` and `/shipments/:id` highlight Shipments, `/dashboard` highlights Overview). The root layout stays free of any sidebar.
- [ ] **D2** `src/components/shared/`: `StatusBadge`, `EtaText`, `EmptyState`. Deliver early; Person 3 depends on them.
- [ ] **D3** Overview page at `/dashboard`: stat cards (total, active, delayed, on-time rate, average delay) from `useShipmentStats`.
- [ ] **D4** Overview charts with the shadcn `chart` wrapper (Recharts): shipments by status, created vs delivered for 7 days.
- [ ] **D5** Shipment list: table with reference, status, origin, destination, ETA; text search, status filter, sort, pagination; row links to `/shipments/:id`; "New shipment" button links to `/shipments/new`.
- [ ] **D6** Loading (Skeleton), empty and error states on every dashboard page you own; responsive check at 375, 768 and 1280 px.
- [x] **L1** Landing design plan with the `frontend-design` skill: short layout and motion plan (ASCII wireframe, hero and preview composition), reviewed against the Dub-inspired landing reference and `DESIGN.md`, recorded in the "Landing page" section of `DESIGN.md`. Palette and type are already fixed by the shared rules. *(after D0)*
- [x] **L2** `src/app/page.tsx` plus `src/components/landing/`: minimal nav (wordmark, an optional "Features" anchor, "Launch Dashboard" button to `/dashboard`). No dashboard sidebar or layout. Page metadata (title, description).
- [x] **L3** Hero: strong headline, one or two sentences of description, primary "Launch Dashboard" button to `/dashboard`.
- [x] **L4** Large product preview of shipment tracking and analytics, built from static sample data kept inside `src/components/landing/`. No Supabase, API, hooks or Leaflet on this page (use a drawn route, not a live map). Reuse `StatusBadge` and the shadcn chart wrapper. Mark the data as sample data.
- [x] **L5** Feature section with three items only: real-time tracking, shipment visibility, analytics. Optional one-line footer. No pricing, testimonials, logos, FAQ or repeated call-to-action banner.
- [ ] **L6** Motion and polish: one subtle orchestrated entrance, no per-section fade-ins; CSS only, no new animation package; respects `prefers-reduced-motion`; responsive at 375, 768 and 1280 px; visible keyboard focus; one `h1`; black primary button on a white page.

### Person 3 — Frontend Tracking
- [ ] **T0** Review the tokens applied in D0 against `DESIGN.md` and the reference images.
- [ ] **T1** (demo search and route focus verified, shared hooks and details connected, pending realtime integration) `/map`: Leaflet + OpenStreetMap, client-only (`next/dynamic`, `ssr: false`), one marker per shipment coloured and iconed by status, popup with reference, route and ETA, link to details; moves live with no refresh.
- [x] **T2** `/shipments/[id]`: summary (status, origin, destination, ETA, delay, progress), small route map, 404 state for unknown id.
- [x] **T3** Tracking history timeline from `useShipmentEvents`, newest first, updates live.
- [x] **T4** `/shipments/new`: form (cargo, quantity, origin, destination) with zod validation and field errors, calls `createShipment`, toast, redirect to `/shipments/:id`. Origin and destination chosen from a preset list of demo branches (from `src/lib/simulator/demo-data.ts`, exported by P1).
- [ ] **T5** `/simulator`: buttons for seed, one tick, inject delay, reset (confirm dialog); auto-run toggle that calls `tick` every 3 s while the page is open; shows last result and errors.
- [ ] **T6** Loading, empty and error states; responsive check at 375, 768 and 1280 px.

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
Agreed now so nobody blocks on anyone. `nav-items.ts` (P2) lists exactly these:

| Label | Route | Owner |
| --- | --- | --- |
| (no nav item) Landing, public | `/` | P2 |
| Overview | `/dashboard` | P2 |
| Shipments | `/shipments` | P2 |
| Map | `/map` | P3 |
| Simulator | `/simulator` | P3 |
| (no nav item) New shipment | `/shipments/new` | P3 |
| (no nav item) Shipment details | `/shipments/[id]` | P3 |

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

## 9. Done so far
- [x] **F0** Project foundation (Next.js, shadcn/ui, deps, docs, skills). See `CHANGELOG.md`.
