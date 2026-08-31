-- Public contact form submissions

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now(),
  constraint contact_messages_name_not_empty check (char_length(trim(name)) > 0),
  constraint contact_messages_email_not_empty check (char_length(trim(email)) > 0),
  constraint contact_messages_subject_not_empty check (char_length(trim(subject)) > 0),
  constraint contact_messages_message_not_empty check (char_length(trim(message)) > 0)
);

create index if not exists contact_messages_created_at_idx on public.contact_messages(created_at desc);

alter table public.contact_messages enable row level security;

create policy "anyone can submit contact messages"
  on public.contact_messages for insert
  with check (true);

create policy "admins read contact messages"
  on public.contact_messages for select
  using (public.is_admin());
