-- SupplyPilot Checkpoint 2: inventory, forecast activity log, restock approvals.
-- Run AFTER 20261217000000_shipments.sql, once, in the Supabase SQL editor
-- (or `supabase db push`). Safe to re-run.
--
-- Access model is unchanged: the browser (anon key) may only READ and subscribe to
-- Realtime. All writes go through Next.js API routes with the service role key.
-- Reference data (branches, products, supply hub) lives in code, not in tables.
-- No foreign keys point at `shipments`, so reset_demo_data() keeps working.

-- ---------------------------------------------------------------------------
-- Shipments gain the product they restock and the branch they deliver to.
-- Both are null for ordinary Checkpoint 1 shipments.
-- ---------------------------------------------------------------------------
alter table public.shipments add column if not exists product_id text;
alter table public.shipments add column if not exists destination_branch_id text;

create index if not exists shipments_restock_idx
  on public.shipments (destination_branch_id, product_id)
  where product_id is not null;

-- ---------------------------------------------------------------------------
-- Stored inventory data
-- ---------------------------------------------------------------------------
create table if not exists public.inventory_levels (
  branch_id       text not null,
  product_id      text not null,
  on_hand         integer not null check (on_hand >= 0),
  last_risk       text check (last_risk in ('ok', 'watch', 'high', 'critical')),
  approving_until timestamptz,  -- short lock: stops two approvals of one item at once
  updated_at      timestamptz not null default now(),
  primary key (branch_id, product_id)
);

create table if not exists public.daily_consumption (
  branch_id   text not null,
  product_id  text not null,
  day         date not null,
  quantity    integer not null check (quantity >= 0),
  primary key (branch_id, product_id, day)
);

create table if not exists public.restock_approvals (
  id                    uuid primary key default gen_random_uuid(),
  branch_id             text not null,
  product_id            text not null,
  quantity_cases        integer not null check (quantity_cases between 1 and 10000),
  recommended_quantity  integer not null check (recommended_quantity >= 0),
  shipment_id           uuid not null,        -- no foreign key on purpose
  shipment_reference    text not null,
  approved_at           timestamptz not null default now()
);

create table if not exists public.forecast_events (
  id           uuid primary key default gen_random_uuid(),
  seq          bigint generated always as identity,  -- stable order when timestamps tie
  branch_id    text not null,
  product_id   text not null,
  shipment_id  uuid,
  reason       text not null check (reason in (
                 'shipment_created', 'shipment_delayed', 'shipment_delivered',
                 'shipment_moved', 'restock_approved', 'demand_spike', 'inventory_seeded')),
  risk_before  text check (risk_before in ('ok', 'watch', 'high', 'critical')),
  risk_after   text not null check (risk_after in ('ok', 'watch', 'high', 'critical')),
  message      text not null,
  created_at   timestamptz not null default now()
);

create index if not exists restock_approvals_approved_at_idx
  on public.restock_approvals (approved_at desc);
create index if not exists forecast_events_order_idx
  on public.forecast_events (created_at desc, seq desc);

-- ---------------------------------------------------------------------------
-- Delivery adds stock, exactly once: only on the transition to 'delivered'.
-- ---------------------------------------------------------------------------
create or replace function public.apply_restock_delivery() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'delivered'
     and old.status is distinct from 'delivered'
     and new.product_id is not null
     and new.destination_branch_id is not null then
    update public.inventory_levels
       set on_hand = on_hand + new.quantity_cases,
           updated_at = now()
     where branch_id = new.destination_branch_id
       and product_id = new.product_id;
  end if;
  return new;
end;
$$;

drop trigger if exists shipments_apply_delivery on public.shipments;
create trigger shipments_apply_delivery
  after update of status on public.shipments
  for each row execute function public.apply_restock_delivery();

-- ---------------------------------------------------------------------------
-- Row level security: read-only for the browser (same as the shipment tables).
-- ---------------------------------------------------------------------------
alter table public.inventory_levels  enable row level security;
alter table public.daily_consumption enable row level security;
alter table public.restock_approvals enable row level security;
alter table public.forecast_events   enable row level security;

drop policy if exists "inventory levels are readable" on public.inventory_levels;
create policy "inventory levels are readable" on public.inventory_levels
  for select to anon, authenticated using (true);

drop policy if exists "daily consumption is readable" on public.daily_consumption;
create policy "daily consumption is readable" on public.daily_consumption
  for select to anon, authenticated using (true);

drop policy if exists "restock approvals are readable" on public.restock_approvals;
create policy "restock approvals are readable" on public.restock_approvals
  for select to anon, authenticated using (true);

drop policy if exists "forecast events are readable" on public.forecast_events;
create policy "forecast events are readable" on public.forecast_events
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- Simulator reset now also clears approvals and the forecast log.
-- Inventory levels and history are left alone; re-seed them with
-- POST /api/simulator/inventory-seed. Service role only, as before.
-- ---------------------------------------------------------------------------
create or replace function public.reset_demo_data() returns integer
language plpgsql security definer set search_path = public as $$
declare
  removed integer;
begin
  select count(*) into removed from public.shipments;
  truncate public.shipment_events, public.shipments,
           public.restock_approvals, public.forecast_events restart identity;
  alter sequence shipment_reference_seq restart with 1001;
  return removed;
end;
$$;

revoke all on function public.reset_demo_data() from public, anon, authenticated;
grant execute on function public.reset_demo_data() to service_role;

-- ---------------------------------------------------------------------------
-- Realtime on the four new tables (idempotent).
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['inventory_levels', 'daily_consumption',
                             'restock_approvals', 'forecast_events'] loop
      if not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public'
                       and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;
