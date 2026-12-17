# Tasks and Ownership

Status: foundation done. `PRD.md` and Checkpoint 1 are in the repo. Team names and owners
are still unassigned. The Checkpoint 1 tasks below are a proposed breakdown, not yet agreed.

## Team

| Member | Name | Role |
| --- | --- | --- |
| A | _TBD_ | _TBD_ |
| B | _TBD_ | _TBD_ |
| C | _TBD_ | _TBD_ |

## Folder ownership

Proposed split by layer. Confirm as a team and fill in the owners.

| Area | Paths | Owner |
| --- | --- | --- |
| UI shell, pages, design system | `src/app/**` (pages), `src/components/**`, `DESIGN.md` | _TBD_ |
| Data and backend | `src/lib/supabase/**`, `src/app/api/**`, `src/types/**`, `supabase/**` | _TBD_ |
| Charts, maps, feature widgets | `src/components/charts/**`, `src/components/map/**` | _TBD_ |
| Generated shadcn primitives | `src/components/ui/**` | Shared. Add via `npx shadcn@latest add`, do not hand-edit without telling the team |

## Shared files (coordinate before changing)

`package.json`, `package-lock.json`, `src/app/layout.tsx`, `src/app/globals.css`,
`src/lib/env.ts`, `AGENTS.md`, database schema, API contracts.

## Tasks

| ID | Task | Owner | Status |
| --- | --- | --- | --- |
| T0 | Project foundation (Next.js, shadcn/ui, deps, docs, skills) | Setup | Done, see `CHANGELOG.md` |
| T1.1 | Supabase schema: shipments, tracking history (persistent), Realtime enabled. Agree contract with the team first | _TBD_ | Not started |
| T1.2 | Shipment types and Zod schemas in `src/types/` (shared contract) | _TBD_ | Not started |
| T1.3 | API: create, list/search/filter shipments, history | _TBD_ | Not started |
| T1.4 | Simulator: generate movement and delays from demo data, write to DB | _TBD_ | Not started |
| T1.5 | Realtime subscription so all devices update live | _TBD_ | Not started |
| T1.6 | Dashboard shell (sidebar) with stats cards and Recharts charts | _TBD_ | Not started |
| T1.7 | Shipments list: create form, search, filter, status/origin/destination/ETA | _TBD_ | Not started |
| T1.8 | Live map (Leaflet + OpenStreetMap) with shipment locations | _TBD_ | Not started |
| T1.9 | Shipment detail with tracking history | _TBD_ | Not started |
| T1.10 | Responsive pass, end-to-end test, Vercel deploy | _TBD_ | Not started |
