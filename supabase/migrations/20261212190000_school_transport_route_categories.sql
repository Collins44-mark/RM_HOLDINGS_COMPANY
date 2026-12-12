-- Route categories for school transport. Additive. Existing routes stay uncategorised.

create table if not exists public.sch_transport_route_categories (
  id uuid primary key default gen_random_uuid(),
  business_unit_id uuid not null references public.business_units(id) on delete restrict,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sch_transport_route_categories_name_len check (char_length(btrim(name)) between 2 and 80),
  unique (id, business_unit_id)
);

create unique index if not exists sch_transport_route_categories_name_uidx
  on public.sch_transport_route_categories (business_unit_id, lower(btrim(name)));

drop trigger if exists sch_transport_route_categories_touch on public.sch_transport_route_categories;
create trigger sch_transport_route_categories_touch before update on public.sch_transport_route_categories
  for each row execute function public.sch_touch_updated_at();

alter table public.sch_transport_route_categories enable row level security;
revoke all on public.sch_transport_route_categories from anon, public;
grant select, insert, update on public.sch_transport_route_categories to authenticated, service_role;

drop policy if exists sch_transport_route_categories_select on public.sch_transport_route_categories;
create policy sch_transport_route_categories_select on public.sch_transport_route_categories
  for select to authenticated using (public.has_business_unit_access(business_unit_id));
drop policy if exists sch_transport_route_categories_insert on public.sch_transport_route_categories;
create policy sch_transport_route_categories_insert on public.sch_transport_route_categories
  for insert to authenticated with check (public.has_business_unit_access(business_unit_id));
drop policy if exists sch_transport_route_categories_update on public.sch_transport_route_categories;
create policy sch_transport_route_categories_update on public.sch_transport_route_categories
  for update to authenticated
  using (public.has_business_unit_access(business_unit_id))
  with check (public.has_business_unit_access(business_unit_id));
drop policy if exists sch_transport_route_categories_delete on public.sch_transport_route_categories;
create policy sch_transport_route_categories_delete on public.sch_transport_route_categories
  for delete to authenticated using (false);

alter table public.sch_transport_routes
  add column if not exists category_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'sch_transport_routes_category_bu_fk'
  ) then
    alter table public.sch_transport_routes
      add constraint sch_transport_routes_category_bu_fk
      foreign key (category_id, business_unit_id)
      references public.sch_transport_route_categories (id, business_unit_id)
      on delete restrict;
  end if;
end
$$;
