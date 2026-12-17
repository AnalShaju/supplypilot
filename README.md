# SupplyPilot

Hackathon project by a team of three. This repository currently contains the **project foundation only**; no product features are built yet.

## Stack
Next.js (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · Recharts · Lucide React · Supabase · Leaflet and React Leaflet · Zod · npm

## Getting started
Requires Node.js 20 or newer (developed on 24) and npm.

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase values
npm run dev                  # http://localhost:3000
```

## Scripts
| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |

Run lint, typecheck and build before opening a pull request.

## Structure
```
src/
  app/            routes, layouts (App Router)
  components/ui/  shadcn/ui primitives (add with: npx shadcn@latest add <name>)
  hooks/          shared React hooks
  lib/            utils, env validation, Supabase clients (lib/supabase/)
  types/          shared TypeScript types
.claude/skills/frontend-design/   Anthropic frontend-design skill
.agents/skills/frontend-design/   same skill for other agents
```

## Environment
See `.env.example`. Only `NEXT_PUBLIC_*` values reach the browser. Keep `SUPABASE_SERVICE_ROLE_KEY` server-side and never commit `.env.local`.

## Team docs
| File | Purpose |
| --- | --- |
| `PRD.md` | Product requirements |
| `TASKS.md` | Assignments and folder ownership |
| `DESIGN.md` | Shared design system |
| `CHECKPOINTS.md` | Official checkpoint requirements |
| `CHANGELOG.md` | Significant changes and decisions |
| `AGENTS.md` / `CLAUDE.md` | Shared AI instructions |

## Notes
- Leaflet needs `window`; render maps in a client component loaded with `next/dynamic` and `ssr: false`, and import `leaflet/dist/leaflet.css` there.

## Running the shipment tracker

Run `npm install`, `npm run build`, then `npm start`. For development, run `npm run dev`.

With no Supabase variables configured, the local server initializes twelve demo shipments on first access and persists changes in `.supplypilot/shipments.json`. Browser views refresh every three seconds. The simulator advances shipments while its page is open.

For a hosted instance, apply `supabase/migrations/001_dispatch.sql` to a fresh Supabase project and set the three variables from `.env.example` in the deployment environment. The hosted adapter commits shipment changes and events together and the tracking hooks subscribe to Supabase Realtime. Use the simulator to seed a fresh database.
