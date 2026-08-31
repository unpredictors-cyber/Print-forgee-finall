-- Align orders with user_id and rebuild support tickets for the live schema.

-- ── Orders: user_id + total_amount columns ───────────────────────────────────
alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.orders add column if not exists total_amount numeric(10,2);

update public.orders
set total_amount = coalesce(
  nullif((metadata->>'total')::numeric, 0),
  ((metadata->>'subtotal')::numeric
    + coalesce((metadata->>'gst')::numeric, 0)
    + coalesce((metadata->>'shipping_fee')::numeric, 0))
)
where total_amount is null
  and metadata is not null
  and metadata ? 'subtotal';
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'orders' and column_name = 'customer_id'
  ) then
    update public.orders
    set user_id = customer_id
    where user_id is null and customer_id is not null;
  end if;
end $$;

drop policy if exists "users read own orders" on public.orders;
create policy "users read own orders"
  on public.orders for select
  using (auth.uid() = user_id or auth.uid() = customer_id);

drop policy if exists "users create own orders" on public.orders;
create policy "users create own orders"
  on public.orders for insert
  with check (auth.uid() = user_id or auth.uid() = customer_id);

drop policy if exists "users update own pending orders" on public.orders;
create policy "users update own pending orders"
  on public.orders for update
  using (
    (auth.uid() = user_id or auth.uid() = customer_id)
    and status in ('PENDING', 'PROCESSING', 'IN_PRODUCTION')
  );

-- ── Support tickets (fresh schema) ───────────────────────────────────────────
drop policy if exists "users manage own tickets" on public.tickets;
drop policy if exists "customers read own tickets" on public.tickets;
drop policy if exists "customers create own tickets" on public.tickets;
drop policy if exists "admins manage tickets" on public.tickets;
drop policy if exists "users read ticket messages" on public.ticket_messages;
drop policy if exists "users create ticket messages" on public.ticket_messages;
drop policy if exists "customers read own ticket messages" on public.ticket_messages;
drop policy if exists "customers create own ticket messages" on public.ticket_messages;
drop policy if exists "admins manage ticket messages" on public.ticket_messages;

drop table if exists public.ticket_messages cascade;
drop table if exists public.tickets cascade;

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  type text not null check (type in ('complaint', 'question', 'return_request')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  subject text not null,
  created_at timestamptz not null default now()
);

create table public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_role text not null check (sender_role in ('customer', 'admin')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists tickets_user_id_idx on public.tickets(user_id);
create index if not exists tickets_created_at_idx on public.tickets(created_at desc);
create index if not exists ticket_messages_ticket_id_idx on public.ticket_messages(ticket_id);

alter table public.tickets enable row level security;
alter table public.ticket_messages enable row level security;

create policy "customers read own tickets"
  on public.tickets for select
  using (auth.uid() = user_id);

create policy "customers create own tickets"
  on public.tickets for insert
  with check (auth.uid() = user_id);

create policy "admins manage tickets"
  on public.tickets for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "customers read own ticket messages"
  on public.ticket_messages for select
  using (
    exists (
      select 1 from public.tickets t
      where t.id = ticket_id and t.user_id = auth.uid()
    )
    or public.is_admin()
  );

create policy "customers create own ticket messages"
  on public.ticket_messages for insert
  with check (
    sender_id = auth.uid()
    and sender_role = 'customer'
    and exists (
      select 1 from public.tickets t
      where t.id = ticket_id and t.user_id = auth.uid()
    )
  );

create policy "admins manage ticket messages"
  on public.ticket_messages for all
  using (public.is_admin())
  with check (public.is_admin());
