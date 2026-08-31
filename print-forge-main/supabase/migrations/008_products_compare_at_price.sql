alter table public.products
  add column if not exists compare_at_price numeric(10,2) check (compare_at_price is null or compare_at_price >= 0);
