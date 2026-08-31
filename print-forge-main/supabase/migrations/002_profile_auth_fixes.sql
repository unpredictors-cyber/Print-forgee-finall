-- Add missing profile fields used by the app
alter table public.profiles
  add column if not exists full_name text not null default '';

-- Let new users create their own profile row
create policy "users insert own profile"
  on public.profiles
  for insert
  with check (auth.uid() = id);

-- Auto-create a profile when a Supabase Auth user is created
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
