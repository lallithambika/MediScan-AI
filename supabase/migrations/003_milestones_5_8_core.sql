-- Migration: Milestones 5-8 core schema
-- Purpose: Drug conflicts, lab reports, standardization, timeline records

create table if not exists public.drug_interaction_rules (
  id uuid primary key default gen_random_uuid(),
  pair_key text not null unique,
  risk_level text not null check (risk_level in ('low', 'medium', 'high')),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.lab_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null check (source_type in ('pdf', 'image', 'xlsx', 'manual')),
  file_name text,
  report_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.lab_tests (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.lab_reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  test_name text not null,
  value numeric,
  unit text,
  normalized_value numeric,
  normalized_unit text,
  status text check (status in ('low', 'normal', 'high', 'invalid')),
  observed_at date,
  panel text,
  created_at timestamptz not null default now()
);

create table if not exists public.records_timeline (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  record_type text not null check (record_type in ('prescription', 'lab_report', 'schedule')),
  reference_id uuid not null,
  occurred_at timestamptz not null default now(),
  meta jsonb not null default '{}'::jsonb
);

create index if not exists idx_lab_reports_user_id on public.lab_reports(user_id);
create index if not exists idx_lab_tests_user_id on public.lab_tests(user_id);
create index if not exists idx_lab_tests_report_id on public.lab_tests(report_id);
create index if not exists idx_records_timeline_user_id on public.records_timeline(user_id);
create index if not exists idx_records_timeline_type on public.records_timeline(record_type);

alter table public.drug_interaction_rules enable row level security;
alter table public.lab_reports enable row level security;
alter table public.lab_tests enable row level security;
alter table public.records_timeline enable row level security;

drop policy if exists drug_rules_select on public.drug_interaction_rules;
create policy drug_rules_select on public.drug_interaction_rules
for select using (true);

drop policy if exists lab_reports_select on public.lab_reports;
drop policy if exists lab_reports_insert on public.lab_reports;
drop policy if exists lab_reports_update on public.lab_reports;
drop policy if exists lab_reports_delete on public.lab_reports;
create policy lab_reports_select on public.lab_reports for select using (auth.uid() = user_id);
create policy lab_reports_insert on public.lab_reports for insert with check (auth.uid() = user_id);
create policy lab_reports_update on public.lab_reports for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy lab_reports_delete on public.lab_reports for delete using (auth.uid() = user_id);

drop policy if exists lab_tests_select on public.lab_tests;
drop policy if exists lab_tests_insert on public.lab_tests;
drop policy if exists lab_tests_update on public.lab_tests;
drop policy if exists lab_tests_delete on public.lab_tests;
create policy lab_tests_select on public.lab_tests for select using (auth.uid() = user_id);
create policy lab_tests_insert on public.lab_tests for insert with check (auth.uid() = user_id);
create policy lab_tests_update on public.lab_tests for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy lab_tests_delete on public.lab_tests for delete using (auth.uid() = user_id);

drop policy if exists timeline_select on public.records_timeline;
drop policy if exists timeline_insert on public.records_timeline;
drop policy if exists timeline_update on public.records_timeline;
drop policy if exists timeline_delete on public.records_timeline;
create policy timeline_select on public.records_timeline for select using (auth.uid() = user_id);
create policy timeline_insert on public.records_timeline for insert with check (auth.uid() = user_id);
create policy timeline_update on public.records_timeline for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy timeline_delete on public.records_timeline for delete using (auth.uid() = user_id);

insert into public.drug_interaction_rules (pair_key, risk_level, note)
values
  ('amoxicillin+warfarin', 'high', 'Avoid together without physician oversight.'),
  ('aspirin+ibuprofen', 'medium', 'Caution: increased bleeding risk.'),
  ('paracetamol+ibuprofen', 'low', 'Usually acceptable short-term; monitor use.')
on conflict (pair_key) do update set
  risk_level = excluded.risk_level,
  note = excluded.note;
