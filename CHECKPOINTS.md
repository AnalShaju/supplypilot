# Checkpoints

Official checkpoint requirements. Paste new ones verbatim as they are revealed. Do not
paraphrase, guess or pre-build unrevealed checkpoints.

| # | Name | Revealed | Status |
| --- | --- | --- | --- |
| 1 | Shipment Tracker | Yes (via `PRD.md`) | Backend done (B0 to B6); integration and deploy (B7) pending |
| 2 | Inventory Forecasting and Restocking | Yes | Backend done (B8 to B14); frontend work and integration and deploy (B15) pending |

## Checkpoint 1 — Shipment Tracker
Source: `PRD.md`. Workflow: Create shipment → Simulate movement → Update database → Broadcast real-time changes → Update dashboard.

### Features
- Dashboard with shipment statistics and charts.
- Create, search and filter shipments.
- Live map with shipment locations.
- Shipment status, origin, destination and ETA.
- Real-time location and status updates.
- Shipment tracking history.
- Simulator to generate shipment movements and delays using demo data.

### Cross-cutting requirements
- Working end-to-end functionality.
- Clean, responsive and modular architecture.
- Persistent shipment data.
- Real-time synchronization across devices.
- Support future checkpoints without rebuilding.

## Checkpoint 2 — Inventory Forecasting and Restocking
**Official requirement:** Predict inventory shortages and recommend restocking. Extend Checkpoint 1 without rebuilding.

### Requirements (as provided by the team)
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

### Team responsibilities
- Person 1: backend, database, forecasting, restock logic and integration.
- Person 2: inventory dashboard, tables and charts.
- Person 3: restock recommendations, risk alerts, simulator and approval UI.

### Constraints
- Extend Checkpoint 1 without rebuilding it; preserve its functionality, routes and Git history.
- Keep the implementation simple.
- Plan in `TASKS.md` section 9; shared types, API contracts and file ownership are defined there.

## Not revealed (do not build)
Supplier reliability, distribution optimization, autonomous AI agent with human approval, AI Copilot.

## Per-checkpoint routine
1. Copy the official text into this file.
2. Add or adjust tasks in `TASKS.md`.
3. Adapt existing features; do not rebuild.
4. Re-test earlier checkpoints.
5. Log what changed and why in `CHANGELOG.md`.
