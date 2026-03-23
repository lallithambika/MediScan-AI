create extension if not exists "pgcrypto";

create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  extracted_text text not null,
  medicines jsonb not null default '[]'::jsonb,
  image_url text
);

alter table public.prescriptions enable row level security;

-- Anonymous users can read/insert (for unauthenticated users)
create policy "Allow anon read prescriptions"
on public.prescriptions
for select
to anon
using (true);

create policy "Allow anon insert prescriptions"
on public.prescriptions
for insert
to anon
with check (user_id is null);

-- Authenticated users can only read/write their own prescriptions
create policy "Allow users read own prescriptions"
on public.prescriptions
for select
using (auth.uid() = user_id);

create policy "Allow users insert own prescriptions"
on public.prescriptions
for insert
with check (auth.uid() = user_id);

create policy "Allow users update own prescriptions"
on public.prescriptions
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Allow users delete own prescriptions"
on public.prescriptions
for delete
using (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('prescriptions', 'prescriptions', true)
on conflict (id) do nothing;

-- Anonymous users can upload to prescriptions bucket
create policy "Allow anon upload prescription objects"
on storage.objects
for insert
to anon
with check (bucket_id = 'prescriptions');

create policy "Allow anon read prescription objects"
on storage.objects
for select
to anon
using (bucket_id = 'prescriptions');

-- Authenticated users can upload and read prescription objects
create policy "Allow auth upload prescription objects"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'prescriptions');

create policy "Allow auth read prescription objects"
on storage.objects
for select
to authenticated
using (bucket_id = 'prescriptions');

-- Allow all users to delete their own prescription objects
create policy "Allow users delete own prescription objects"
on storage.objects
for delete
using (bucket_id = 'prescriptions' and auth.uid() = owner);

create table if not exists public.allergies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  allergy text not null,
  severity text not null check (severity in ('low','medium','high')),
  created_at timestamptz not null default now()
);

alter table public.allergies enable row level security;

create policy "Allow users read own allergies"
on public.allergies
for select
using (auth.uid() = user_id);

create policy "Allow users insert own allergies"
on public.allergies
for insert
with check (auth.uid() = user_id);

create policy "Allow users update own allergies"
on public.allergies
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Allow users delete own allergies"
on public.allergies
for delete
using (auth.uid() = user_id);
