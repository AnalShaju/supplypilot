# Checkpoints

Official checkpoint requirements. Paste new ones verbatim as they are revealed. Do not
paraphrase, guess or pre-build unrevealed checkpoints.

| # | Name | Revealed | Status |
| --- | --- | --- | --- |
| 1 | Shipment Tracker | Yes (via `PRD.md`) | Not started |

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

## Not revealed (do not build)
Inventory management, supplier reliability, distribution optimization, autonomous AI agent with human approval, AI Copilot.

## Per-checkpoint routine
1. Copy the official text into this file.
2. Add or adjust tasks in `TASKS.md`.
3. Adapt existing features; do not rebuild.
4. Re-test earlier checkpoints.
5. Log what changed and why in `CHANGELOG.md`.
