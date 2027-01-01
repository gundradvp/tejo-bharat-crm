-- Persist Excel Sheet custom column definitions & per-customer custom values in Supabase
-- so changes on localhost sync to production and survive customer re-imports.

alter table public.customers
  add column if not exists sheet_custom_fields jsonb not null default '{}'::jsonb;

create table if not exists public.customer_sheet_columns (
  key text primary key,
  label text not null,
  col_type text not null default 'text' check (col_type in ('text', 'number', 'currency')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customer_sheet_columns enable row level security;

drop policy if exists "Allow authenticated full access to customer_sheet_columns" on public.customer_sheet_columns;
create policy "Allow authenticated full access to customer_sheet_columns"
  on public.customer_sheet_columns
  for all
  to authenticated
  using (true)
  with check (true);
