# Supabase setup (Person 1)

## 1. Apply the schema
In the Supabase dashboard open **SQL Editor**, paste the contents of
`migrations/20261217000000_shipments.sql` and run it. It is safe to run again.

It creates `shipments` and `shipment_events`, turns on row level security with
**read-only** access for the browser, adds `reset_demo_data()` (service role only)
and enables Realtime on both tables.

## 2. Fill in `.env.local`
Copy `.env.example` to `.env.local` in the project root (it is gitignored) and set:

| Variable | Where to find it | Used by |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings, API | browser and server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project Settings, API: `anon` key, or the **publishable** key on newer projects | browser (read and Realtime only) |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings, API: `service_role` key, or the **secret** key on newer projects | server only (API routes) |

Never paste these keys into chat, commits or screenshots. Restart `npm run dev` after editing the file.

## 3. Share with the team
Teammates create their own `.env.local` with the same three values. Send them the keys privately; do not commit them.

## Verify in the dashboard
- Table Editor shows `shipments` and `shipment_events`, both marked RLS enabled.
- Database, Publications, `supabase_realtime` lists both tables.
