# AI Development Instructions

Shared by every AI tool in this repo (`CLAUDE.md` imports this file).

## Context
Before starting, read `PRD.md`, `TASKS.md`, `DESIGN.md` and `CHECKPOINTS.md`.
If one of them is missing or empty, say so and ask. Do not invent requirements.

## Collaboration
- Identify the assigned team member first.
- Work only on assigned tasks and folders (see `TASKS.md`).
- Do not overwrite teammates' work.
- Coordinate changes to shared files, database schemas and API contracts with the team before making them.

## Development Workflow
For every task:

1. **Understand**: read requirements and existing code.
2. **Plan**: give a short implementation plan.
3. **Implement**: write simple, modular code.
4. **Test**: verify functionality, edge cases and errors.
5. **Fix**: resolve issues and repeat the tests.
6. **Review**: check the implementation against the requirements.
7. **Complete**: update `TASKS.md` and `CHANGELOG.md` after verification.

## Checkpoint Rules
- Implement only the requirements of checkpoints that have been revealed.
- Adapt existing functionality instead of rebuilding it.
- Preserve previously working features unless requirements conflict.
- Test previous and new functionality.
- Document what changed and why in `CHANGELOG.md`.

## Engineering Rules
- **Before implementing any frontend task:** (1) read `DESIGN.md`, (2) inspect the relevant images in `design-references/` (`herooo.png` for the landing page, `dashbord.jpg` for dashboard screens), (3) use the `frontend-design` skill (`.claude/skills/frontend-design/`, mirrored in `.agents/skills/frontend-design/`). The images are inspiration, not exact copies. Say in your plan that you did all three.
- Follow `DESIGN.md`.
- Reuse existing components (`src/components/ui/` first).
- Avoid overengineering.
- Never fabricate functionality or test results.
- Never expose API keys. Secrets live only in `.env.local`.
- Never force-push or commit without permission.

## Project Conventions
- Stack: Next.js App Router, TypeScript, Tailwind CSS v4, shadcn/ui, Recharts, Lucide, Supabase, Leaflet, Zod, npm.
- Imports use the `@/*` alias (maps to `src/*`).
- Validate external input (forms, API bodies, env) with Zod.
- Leaflet touches `window`; load map components with `next/dynamic` and `ssr: false`.
- Verify before declaring done: `npm run lint`, `npm run typecheck`, `npm run build`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
