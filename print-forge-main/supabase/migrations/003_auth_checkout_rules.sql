-- Secure email lookup for login/signup validation (returns boolean only)
create or replace function public.email_exists(check_email text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where lower(trim(email)) = lower(trim(check_email))
  );
$$;

grant execute on function public.email_exists(text) to anon, authenticated;

-- Require core profile fields for registered customers
alter table public.profiles
  alter column email set not null;

alter table public.profiles
  alter column full_name set not null;

-- Enforce non-empty profile values at the database level
alter table public.profiles drop constraint if exists profiles_email_not_empty;
alter table public.profiles
  add constraint profiles_email_not_empty check (length(trim(email)) > 0);

alter table public.profiles drop constraint if exists profiles_full_name_not_empty;
alter table public.profiles
  add constraint profiles_full_name_not_empty check (length(trim(full_name)) > 0);
