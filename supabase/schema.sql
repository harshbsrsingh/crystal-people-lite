-- Crystal People (Lite) — Supabase Postgres Schema
-- One row per employee monthly performance check-in.

create table if not exists public.employees (
  id text primary key,
  name text not null,
  email text not null unique,
  role text not null check (role in ('manager', 'employee')),
  title text not null,
  department text not null,
  location text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.monthly_reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null references public.employees(id) on delete cascade,
  employee_name text not null,
  manager_id text not null references public.employees(id),
  manager_name text not null,
  review_month text not null check (review_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance smallint not null check (attendance between 1 and 5),
  teamwork smallint not null check (teamwork between 1 and 5),
  overall_score numeric(3, 2) generated always as (
    round(((output_quality + attendance + teamwork)::numeric / 3), 2)
  ) stored,
  comment text not null check (char_length(trim(comment)) >= 3),
  ai_coaching_used boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_employee_review_month unique (employee_id, review_month)
);

create index if not exists idx_monthly_reviews_employee_month
  on public.monthly_reviews (employee_id, review_month desc);

create index if not exists idx_monthly_reviews_month_created
  on public.monthly_reviews (review_month desc, created_at desc);

create index if not exists idx_monthly_reviews_manager_id
  on public.monthly_reviews (manager_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_monthly_reviews_updated_at on public.monthly_reviews;
create trigger trg_monthly_reviews_updated_at
  before update on public.monthly_reviews
  for each row
  execute function public.set_updated_at();

-- Prototype RLS policies:
-- Because the Lite specification uses hardcoded demo accounts without Supabase Auth,
-- Next.js server routes interact via anon/service keys and enforce role/input checks.
-- In production, replace these with auth.uid() JWT-scoped policies.
alter table public.employees enable row level security;
alter table public.monthly_reviews enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.employees to anon, authenticated;
grant select, insert, update on public.monthly_reviews to anon, authenticated;

drop policy if exists "prototype_employees_read" on public.employees;
create policy "prototype_employees_read"
  on public.employees
  for select
  to anon, authenticated
  using (true);

drop policy if exists "prototype_reviews_read" on public.monthly_reviews;
create policy "prototype_reviews_read"
  on public.monthly_reviews
  for select
  to anon, authenticated
  using (true);

drop policy if exists "prototype_reviews_insert" on public.monthly_reviews;
create policy "prototype_reviews_insert"
  on public.monthly_reviews
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "prototype_reviews_update" on public.monthly_reviews;
create policy "prototype_reviews_update"
  on public.monthly_reviews
  for update
  to anon, authenticated
  using (true)
  with check (true);
