create table public.dispatch_revision (id boolean primary key default true check(id), version bigint not null default 0, sequence integer not null default 1000);
insert into public.dispatch_revision(id) values(true);
create table public.shipments (
 id uuid primary key, payload jsonb not null,
 status text generated always as (payload->>'status') stored,
 created_at text generated always as (payload->>'createdAt') stored
);
create index on public.shipments(status);
create index on public.shipments(created_at);
create table public.shipment_events (
 id uuid primary key, shipment_id uuid not null references public.shipments on delete cascade, payload jsonb not null,
 created_at text generated always as (payload->>'createdAt') stored
);
create index on public.shipment_events(shipment_id,created_at desc);
alter table public.dispatch_revision enable row level security;
alter table public.shipments enable row level security;
alter table public.shipment_events enable row level security;
create policy read_shipments on public.shipments for select to anon,authenticated using(true);
create policy read_events on public.shipment_events for select to anon,authenticated using(true);
grant select on public.shipments,public.shipment_events to anon,authenticated;
alter publication supabase_realtime add table public.shipments,public.shipment_events;

create function public.read_dispatch() returns jsonb language sql stable as $$
 select jsonb_build_object('version',version,'state',jsonb_build_object('sequence',sequence,'items',coalesce((select jsonb_agg(payload) from public.shipments),'[]'::jsonb),'events',coalesce((select jsonb_agg(payload order by created_at desc) from public.shipment_events),'[]'::jsonb))) from public.dispatch_revision where id;
$$;
create function public.commit_dispatch(expected bigint,next_sequence integer,removed uuid[],changed jsonb,added jsonb) returns boolean language plpgsql as $$
begin
 update public.dispatch_revision set version=version+1,sequence=next_sequence where id and version=expected;
 if not found then return false; end if;
 delete from public.shipments where id=any(removed);
 insert into public.shipments(id,payload) select (val->>'id')::uuid,val from jsonb_array_elements(changed) val on conflict(id) do update set payload=excluded.payload;
 insert into public.shipment_events(id,shipment_id,payload) select (val->>'id')::uuid,(val->>'shipmentId')::uuid,val from jsonb_array_elements(added) val;
 return true;
end; $$;
revoke all on function public.read_dispatch(),public.commit_dispatch(bigint,integer,uuid[],jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.read_dispatch(),public.commit_dispatch(bigint,integer,uuid[],jsonb,jsonb) to service_role;