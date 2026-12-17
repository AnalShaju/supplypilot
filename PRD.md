# SupplyPilot — PRD

## Objective
Build an intelligent supply chain management platform for Dunder Mifflin, starting with real-time paper shipment tracking (Checkpoint 1) and extending it to inventory forecasting and restocking (Checkpoint 2).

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
| `/simulator` | Simulator (Checkpoint 1 controls, plus inventory seed and demand spike in Checkpoint 2) |
| `/inventory` | Inventory dashboard (Checkpoint 2) |
| `/inventory/[branchId]/[productId]` | Item forecast detail (Checkpoint 2) |
| `/restock` | Restock recommendations, risk alerts and approval (Checkpoint 2) |

## Checkpoint 2 — Inventory Forecasting and Restocking

**Official requirement:** Predict inventory shortages and recommend restocking. Extend Checkpoint 1 without rebuilding.

### Features
- Inventory management by branch and product.
- Historical daily stock consumption.
- Demand forecasting using a seven-day moving average.
- Predicted stockout dates.
- Shortage risk detection using incoming shipment quantities and ETAs.
- Restock quantity and timing recommendations.
- Human approval for creating restock shipments.
- Automatic forecast recalculation when shipments are delayed or delivered.
- Inventory dashboard and forecast charts using the existing design system.
- Simulated demand increases for demonstration.

### Key concepts
- **Branch and product:** the 7 demo branches and 6 paper products (counted in cases). Stock is tracked for every branch and product pair.
- **Forecast:** average daily demand is the 7-day moving average of daily consumption. Stock runs down at that rate; incoming shipments add their quantity at their ETA. The first moment stock reaches zero is the predicted stockout date.
- **Risk:** `ok`, `watch`, `high` or `critical` by how soon the stockout is. A delayed incoming shipment that arrives after the stockout raises the risk.
- **Recommendation:** how many cases to order and by when, so the shipment arrives before the stockout. Shown only when risk is above `ok`.
- **Approval:** a person reviews a recommendation, may change the quantity and approves it. Approval creates an ordinary shipment from the supply hub to the branch. Nothing is ordered automatically.
- **Recalculation:** forecasts are computed from live inventory and live shipments, so a delayed, delivered or newly created shipment changes them immediately and open screens update through Realtime. Delivery adds the quantity to the branch's stock.
- The exact rules, thresholds and worked examples are in `TASKS.md` section 9.2.

### Workflow
Seed inventory → Forecast demand and stockouts → Detect shortage risk against incoming shipments → Recommend restock → Person approves → Restock shipment created and tracked (Checkpoint 1) → Delivery adds stock → Forecast recalculates.

### Requirements
- Everything from Checkpoint 1 keeps working, with the same routes and data. Checkpoint 2 only adds to it.
- Persistent inventory, consumption history and approvals.
- Real-time synchronization across devices.
- Same tech stack and design system; no new services.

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
Supplier reliability, distribution optimization, autonomous AI agent with human approval and AI Copilot. (Inventory management was revealed as Checkpoint 2.)

Implement future features only when relevant checkpoint requirements are revealed.

## SDG Alignment
- SDG 9 — Industry, Innovation and Infrastructure.
- SDG 12 — Responsible Consumption and Production.
- SDG 13 — Climate Action.
