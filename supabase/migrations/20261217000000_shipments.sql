-- SupplyPilot Checkpoint 1: shipments and tracking history.
-- Run once in the Supabase SQL editor (or `supabase db push`). Safe to re-run.
--
-- Access model: the browser (anon key) may only READ and subscribe to Realtime.
-- All writes go through Next.js API routes using the service role key, which
-- bypasses RLS. No insert/update/delete policies exist on purpose.

create sequence if not exists shipment_reference_seq start 1001;

create table if not exists public.shipments (
  id                uuid primary key default gen_random_uuid(),
  reference         text not null unique default ('DM-' || nextval('shipment_reference_seq')),
  cargo             text not null check (char_length(cargo) between 1 and 80),
  quantity_cases    integer not null check (quantity_cases between 1 and 10000),
  status            text not null default 'pending'
                    check (status in ('pending', 'in_transit', 'delayed', 'delivered')),
  origin_name       text not null,
  origin_lat        double precision not null check (origin_lat between -90 and 90),
  origin_lng        double precision not null check (origin_lng between -180 and 180),
  destination_name  text not null,
  destination_lat   double precision not null check (destination_lat between -90 and 90),
  destination_lng   double precision not null check (destination_lng between -180 and 180),
  current_lat       double precision not null check (current_lat between -90 and 90),
  current_lng       double precision not null check (current_lng between -180 and 180),
  progress          double precision not null default 0 check (progress between 0 and 1),
  delay_minutes     integer not null default 0 check (delay_minutes >= 0),
  eta               timestamptz not null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  delivered_at      timestamptz
);

create table if not exists public.shipment_events (
  id           uuid primary key default gen_random_uuid(),
  seq          bigint generated always as identity,  -- stable order when timestamps tie
  shipment_id  uuid not null references public.shipments (id) on delete cascade,
  type         text not null
               check (type in ('created', 'departed', 'moved', 'delayed', 'resumed', 'delivered')),
  status       text not null
               check (status in ('pending', 'in_transit', 'delayed', 'delivered')),
  lat          double precision not null check (lat between -90 and 90),
  lng          double precision not null check (lng between -180 and 180),
  message      text not null,
  created_at   timestamptz not null default now()
);

create index if not exists shipments_status_idx     on public.shipments (status);
create index if not exists shipments_created_at_idx on public.shipments (created_at desc);
create index if not exists shipments_eta_idx        on public.shipments (eta);
create index if not exists shipment_events_shipment_idx
  on public.shipment_events (shipment_id, created_at desc, seq desc);

-- Keep updated_at honest on every update.
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists shipments_set_updated_at on public.shipments;
create trigger shipments_set_updated_at
  before update on public.shipments
  for each row execute function public.set_updated_at();

-- Row level security: read-only for the browser.
alter table public.shipments       enable row level security;
alter table public.shipment_events enable row level security;

drop policy if exists "shipments are readable" on public.shipments;
create policy "shipments are readable" on public.shipments
  for select to anon, authenticated using (true);

drop policy if exists "shipment events are readable" on public.shipment_events;
create policy "shipment events are readable" on public.shipment_events
  for select to anon, authenticated using (true);

-- Simulator reset: wipes demo data and restarts the DM- numbering.
-- Callable only with the service role key.
create or replace function public.reset_demo_data() returns integer
language plpgsql security definer set search_path = public as $$
declare
  removed integer;
begin
  select count(*) into removed from public.shipments;
  truncate public.shipment_events, public.shipments restart identity;
  alter sequence shipment_reference_seq restart with 1001;
  return removed;
end;
$$;

revoke all on function public.reset_demo_data() from public, anon, authenticated;
grant execute on function public.reset_demo_data() to service_role;

-- Realtime: broadcast row changes on both tables (idempotent).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public'
                     and tablename = 'shipments') then
      alter publication supabase_realtime add table public.shipments;
    end if;
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public'
                     and tablename = 'shipment_events') then
      alter publication supabase_realtime add table public.shipment_events;
    end if;
  end if;
end $$;
