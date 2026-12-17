# SupplyPilot — PRD

## Objective
Build an intelligent supply chain management platform for Dunder Mifflin, starting with real-time paper shipment tracking.

## Checkpoint 1 — Shipment Tracker

### Features
- Dashboard with shipment statistics and charts.
- Create, search and filter shipments.
- Live map with shipment locations.
- Shipment status, origin, destination and ETA.
- Real-time location and status updates.
- Shipment tracking history.
- Simulator to generate shipment movements and delays using demo data.

### Public Landing Page (team scope addition to Checkpoint 1)
A public marketing page at `/` that introduces the product and sends visitors to the dashboard.

- Premium, minimal, modern SaaS design, built with the `frontend-design` skill and `DESIGN.md`.
- Minimal navigation bar.
- Strong hero headline and short product description.
- Primary "Launch Dashboard" button that opens `/dashboard`.
- Large product preview showing shipment tracking and analytics (static sample data).
- Feature section highlighting real-time tracking, shipment visibility and analytics.
- Subtle animations and a responsive layout.
- Avoid generic logistics templates, excessive gradients and unnecessary sections.
- Does not use the dashboard sidebar or dashboard layout.

### Routes
| Route | Page |
| --- | --- |
| `/` | Landing page (public) |
| `/dashboard` | Dashboard overview |
| `/shipments` | Shipment list |
| `/shipments/new` | Create shipment |
| `/shipments/[id]` | Shipment details and tracking history |
| `/map` | Live tracking map |
| `/simulator` | Simulator |

## Tech Stack
- Next.js — frontend and backend
- TypeScript
- Tailwind CSS
- shadcn/ui — components
- Recharts — charts
- Lucide — icons
- Supabase — database and Realtime
- Leaflet + OpenStreetMap — maps
- Vercel — deployment

## Workflow
Create shipment → Simulate movement → Update database → Broadcast real-time changes → Update dashboard.

## Requirements
- Working end-to-end functionality.
- Clean, responsive and modular architecture.
- Persistent shipment data.
- Real-time synchronization across devices.
- Support future checkpoints without rebuilding.

## Future Scope
Inventory management, supplier reliability, distribution optimization, autonomous AI agent with human approval and AI Copilot.

Implement future features only when relevant checkpoint requirements are revealed.

## SDG Alignment
- SDG 9 — Industry, Innovation and Infrastructure.
- SDG 12 — Responsible Consumption and Production.
- SDG 13 — Climate Action.
