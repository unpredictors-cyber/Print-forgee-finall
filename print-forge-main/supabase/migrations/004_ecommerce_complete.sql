-- Schema alignment, order_items, cascade deletes, and RLS for full e-commerce flow

-- ── Products: columns expected by the app ──────────────────────────────────
alter table public.products
  add column if not exists slug text,
  add column if not exists size_reference text not null default '',
  add column if not exists category text,
  add column if not exists is_active boolean;

update public.products
set is_active = coalesce(is_active, is_published, false)
where is_active is null;

alter table public.products
  alter column is_active set default false;

-- Convert color/material arrays to jsonb when still text[]
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'products'
      and column_name = 'available_colors' and udt_name = '_text'
  ) then
    alter table public.products
      alter column available_colors type jsonb
      using coalesce(to_jsonb(available_colors), '[]'::jsonb);
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'products'
      and column_name = 'available_materials' and udt_name = '_text'
  ) then
    alter table public.products
      alter column available_materials type jsonb
      using coalesce(to_jsonb(available_materials), '[]'::jsonb);
  end if;
end $$;

alter table public.products
  alter column available_colors set default '[]'::jsonb,
  alter column available_materials set default '[]'::jsonb;

-- ── Reviews: denormalized display name ─────────────────────────────────────
alter table public.reviews
  add column if not exists user_name text not null default 'Customer';

-- ── Orders: normalized line items ────────────────────────────────────────────
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  image text not null default '',
  color text not null default '',
  material text not null default '',
  quantity int not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0),
  created_at timestamptz not null default now()
);

create index if not exists order_items_order_id_idx on public.order_items(order_id);

-- ── Tickets: subject line + in-progress status ─────────────────────────────
alter table public.tickets
  add column if not exists subject text not null default 'Support request';

do $$
begin
  if not exists (
    select 1 from pg_enum e
    join pg_type t on e.enumtypid = t.oid
    where t.typname = 'ticket_status' and e.enumlabel = 'IN_PROGRESS'
  ) then
    alter type public.ticket_status add value if not exists 'IN_PROGRESS' before 'RESOLVED';
  end if;
exception when others then null;
end $$;

-- ── Cascade deletes (profiles/orders/order_items/reviews → auth.users) ───────
alter table public.profiles
  drop constraint if exists profiles_id_fkey;
alter table public.profiles
  add constraint profiles_id_fkey
  foreign key (id) references auth.users(id) on delete cascade;

alter table public.orders
  drop constraint if exists orders_customer_id_fkey;
alter table public.orders
  add constraint orders_customer_id_fkey
  foreign key (customer_id) references public.profiles(id) on delete cascade;

alter table public.reviews
  drop constraint if exists reviews_user_id_fkey;
alter table public.reviews
  add constraint reviews_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete cascade;

alter table public.tickets
  drop constraint if exists tickets_customer_id_fkey;
alter table public.tickets
  add constraint tickets_customer_id_fkey
  foreign key (customer_id) references public.profiles(id) on delete cascade;

-- ── RLS for order_items ──────────────────────────────────────────────────────
alter table public.order_items enable row level security;

create policy "users read own order items"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = auth.uid()
    )
  );

create policy "admins manage order items"
  on public.order_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- Customers can create orders for themselves
create policy "users create own orders"
  on public.orders for insert
  with check (auth.uid() = customer_id);

create policy "users update own pending orders"
  on public.orders for update
  using (auth.uid() = customer_id and status in ('PENDING', 'PROCESSING', 'IN_PRODUCTION'));

-- Customers can insert order items on their own orders
create policy "users create own order items"
  on public.order_items for insert
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = auth.uid()
    )
  );

-- Customers can create ticket messages on their tickets
create policy "users create ticket messages"
  on public.ticket_messages for insert
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.tickets t
      where t.id = ticket_id and t.customer_id = auth.uid()
    )
  );

-- Admins can update profiles (team management)
create policy "admins update profiles"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());
