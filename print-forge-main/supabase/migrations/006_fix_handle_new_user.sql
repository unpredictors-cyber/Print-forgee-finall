-- Fix signup failures: handle_new_user must use user_role enum values and satisfy
-- profiles_email_not_empty / profiles_full_name_not_empty constraints from 003.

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

-- Backfill profiles for auth users created while the trigger was broken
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

-- Repair any existing rows with empty full_name (violates profiles_full_name_not_empty)
update public.profiles p
set full_name = coalesce(
  nullif(trim(p.full_name), ''),
  nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
  'Customer'
)
from auth.users u
where p.id = u.id
  and length(trim(coalesce(p.full_name, ''))) = 0;
