-- Development fund amounts by school level, and the student payments against them.
-- Separate from tuition, transport, and store charges.

create table if not exists public.sch_development_fund_rates (
  id uuid primary key default gen_random_uuid(),
  business_unit_id uuid not null references public.business_units(id) on delete restrict,
  academic_year_id uuid not null,
  level_id uuid not null,
  amount numeric(14, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sch_development_fund_rates_amount check (amount >= 0),
  constraint sch_development_fund_rates_year_bu_fk foreign key (academic_year_id, business_unit_id)
    references public.sch_academic_years (id, business_unit_id) on delete restrict,
  constraint sch_development_fund_rates_level_bu_fk foreign key (level_id, business_unit_id)
    references public.sch_class_levels (id, business_unit_id) on delete restrict
);

create unique index if not exists sch_development_fund_rates_year_level_uidx
  on public.sch_development_fund_rates (business_unit_id, academic_year_id, level_id);

drop trigger if exists sch_development_fund_rates_touch on public.sch_development_fund_rates;
create trigger sch_development_fund_rates_touch before update on public.sch_development_fund_rates
  for each row execute function public.sch_touch_updated_at();

create table if not exists public.sch_development_fund_payments (
  id uuid primary key default gen_random_uuid(),
  business_unit_id uuid not null references public.business_units(id) on delete restrict,
  academic_year_id uuid not null,
  level_id uuid not null,
  enrollment_id uuid not null,
  student_id uuid not null,
  amount numeric(14, 2) not null,
  method text not null,
  payment_date date not null,
  reference text not null default '',
  notes text not null default '',
  request_id uuid not null,
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sch_development_fund_payments_amount check (amount > 0),
  constraint sch_development_fund_payments_method check (method in ('CASH', 'MOBILE_MONEY', 'BANK')),
  constraint sch_development_fund_payments_year_bu_fk foreign key (academic_year_id, business_unit_id)
    references public.sch_academic_years (id, business_unit_id) on delete restrict,
  constraint sch_development_fund_payments_level_bu_fk foreign key (level_id, business_unit_id)
    references public.sch_class_levels (id, business_unit_id) on delete restrict,
  constraint sch_development_fund_payments_enrollment_bu_fk foreign key (enrollment_id, business_unit_id)
    references public.sch_student_enrollments (id, business_unit_id) on delete restrict,
  constraint sch_development_fund_payments_student_bu_fk foreign key (student_id, business_unit_id)
    references public.sch_students (id, business_unit_id) on delete restrict
);

create unique index if not exists sch_development_fund_payments_request_uidx
  on public.sch_development_fund_payments (business_unit_id, request_id);

create index if not exists sch_development_fund_payments_enrollment_idx
  on public.sch_development_fund_payments (business_unit_id, academic_year_id, enrollment_id);

drop trigger if exists sch_development_fund_payments_touch on public.sch_development_fund_payments;
create trigger sch_development_fund_payments_touch before update on public.sch_development_fund_payments
  for each row execute function public.sch_touch_updated_at();

alter table public.sch_development_fund_rates enable row level security;
alter table public.sch_development_fund_payments enable row level security;
revoke all on public.sch_development_fund_rates, public.sch_development_fund_payments from anon, public;
grant select, insert, update on public.sch_development_fund_rates, public.sch_development_fund_payments to authenticated, service_role;

drop policy if exists sch_development_fund_rates_all on public.sch_development_fund_rates;
create policy sch_development_fund_rates_all on public.sch_development_fund_rates
  for all to authenticated
  using (public.has_business_unit_access(business_unit_id))
  with check (public.has_business_unit_access(business_unit_id));

drop policy if exists sch_development_fund_payments_all on public.sch_development_fund_payments;
create policy sch_development_fund_payments_all on public.sch_development_fund_payments
  for all to authenticated
  using (public.has_business_unit_access(business_unit_id))
  with check (public.has_business_unit_access(business_unit_id));
