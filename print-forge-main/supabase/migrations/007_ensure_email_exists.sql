-- Ensure email_exists RPC exists for signup duplicate detection (not used for login).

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
