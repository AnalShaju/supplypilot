# SupplyPilot

Hackathon project by a team of three. The shipment tracker includes dashboards, shipment search, a creation form, tracking maps, event history and simulator controls.

## Stack
Next.js (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · Recharts · Lucide React · Supabase · Leaflet and React Leaflet · Zod · npm

## Getting started
Requires Node.js 20 or newer (developed on 24) and npm.

```bash
npm install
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
Without Supabase credentials, the shipment pages run in demo mode with shared records saved for the current browser tab. With the public URL and anon key plus the server-only service role key configured, shipment operations use the team API and Supabase Realtime. Apply the shipment migration before connecting the database. See `.env.example`. Only `NEXT_PUBLIC_*` values reach the browser. Keep `SUPABASE_SERVICE_ROLE_KEY` server-side and never commit `.env.local`.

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
