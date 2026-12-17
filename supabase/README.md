# Supabase setup (Person 1)

## 1. Apply the schema
In the Supabase dashboard open **SQL Editor**, paste the contents of
`migrations/20261217000000_shipments.sql` and run it. It is safe to run again.

It creates `shipments` and `shipment_events`, turns on row level security with
**read-only** access for the browser, adds `reset_demo_data()` (service role only)
and enables Realtime on both tables.

## 1b. Apply the Checkpoint 2 schema (inventory)
Run this **after** step 1. In **SQL Editor** paste the contents of
`migrations/20261218000000_inventory.sql` and run it. It is safe to run again; it does not edit the old migration.

It adds `product_id` and `destination_branch_id` to `shipments`, creates `inventory_levels`, `daily_consumption`,
`restock_approvals` and `forecast_events` (read-only RLS for the browser), a trigger that adds a restock's quantity to
stock **once** when its shipment is delivered, a new `reset_demo_data()` that also clears approvals and the forecast log,
and Realtime on the four new tables.

After it runs, load the demo data once: `POST /api/simulator/inventory-seed` (the simulator page does this).

## 2. Fill in `.env.local`
Copy `.env.example` to `.env.local` in the project root (it is gitignored) and set:

| Variable | Where to find it | Used by |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings, API | browser and server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project Settings, API: `anon` key, or the **publishable** key on newer projects | browser (read and Realtime only) |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings, API: `service_role` key, or the **secret** key on newer projects | server only (API routes) |
| `SIMULATOR_KEY` | You choose it (any long random text) | server only; the simulator page asks for it. Required in production, optional locally |
| `NEXT_PUBLIC_DATA_SOURCE` | Optional: `fixtures` to work offline | browser |

Never paste these keys into chat, commits or screenshots. Restart `npm run dev` after editing the file.

## 3. Share with the team
Teammates create their own `.env.local` with the same three values. Send them the keys privately; do not commit them.

## Verify in the dashboard
- Table Editor shows `shipments` and `shipment_events`, both marked RLS enabled.
- Database, Publications, `supabase_realtime` lists `shipments`, `shipment_events`, `inventory_levels`,
  `daily_consumption`, `restock_approvals` and `forecast_events`.
- Table Editor shows the four inventory tables, all marked RLS enabled.
