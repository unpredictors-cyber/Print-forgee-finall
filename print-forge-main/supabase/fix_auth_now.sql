-- Run this entire script in Supabase → SQL Editor → New query → Run
-- Project: https://supabase.com/dashboard/project/qccxvugjjqzagrbshiql/sql
--
-- Repairs signup + profile auto-creation. Uses user_role enum (CUSTOMER) — not lowercase text.

-- 1) Ensure profiles table + enum exist
do $$ begin
  create type public.user_role as enum ('CUSTOMER', 'ADMIN', 'MASTER_ADMIN');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade
);

alter table public.profiles add column if not exists email text not null default '';
alter table public.profiles add column if not exists full_name text not null default '';
alter table public.profiles add column if not exists scopes text[] not null default '{}';
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists address jsonb;
alter table public.profiles add column if not exists created_at timestamptz not null default now();

-- role column: use enum when possible (do not add as lowercase text)
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'role'
  ) then
    alter table public.profiles
      add column role public.user_role not null default 'CUSTOMER';
  end if;
end $$;

-- Drop legacy lowercase role check if present from an older repair
alter table public.profiles drop constraint if exists profiles_role_check;

-- 2) RLS policies
alter table public.profiles enable row level security;

drop policy if exists "users insert own profile" on public.profiles;
create policy "users insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "users read own profile" on public.profiles;
create policy "users read own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- 3) Auto-create profile on signup (enum-safe + non-empty full_name fallback)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, scopes)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'Customer'),
    'CUSTOMER',
    '{}'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 4) Backfill profiles for existing auth users
insert into public.profiles (id, email, full_name, role, scopes)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), 'Customer'),
  'CUSTOMER'::public.user_role,
  '{}'
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
);

-- 5) Fill missing email/name on existing profile rows
update public.profiles p
set
  email = coalesce(nullif(trim(p.email), ''), u.email, ''),
  full_name = coalesce(
    nullif(trim(p.full_name), ''),
    nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
    'Customer'
  )
from auth.users u
where p.id = u.id;
