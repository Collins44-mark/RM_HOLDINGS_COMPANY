-- Employee NSSF and employer WCF settings on existing school staff.
-- Amounts are calculated from the current salary. Salary payments are left unchanged.

alter table public.sch_staff
  add column if not exists nssf_enabled boolean not null default true,
  add column if not exists nssf_employee_percent numeric(6, 3) not null default 10,
  add column if not exists wcf_enabled boolean not null default true,
  add column if not exists wcf_percent numeric(6, 3) not null default 0.5;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'sch_staff_nssf_percent_range') then
    alter table public.sch_staff
      add constraint sch_staff_nssf_percent_range check (nssf_employee_percent >= 0 and nssf_employee_percent <= 100);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'sch_staff_wcf_percent_range') then
    alter table public.sch_staff
      add constraint sch_staff_wcf_percent_range check (wcf_percent >= 0 and wcf_percent <= 100);
  end if;
end
$$;
