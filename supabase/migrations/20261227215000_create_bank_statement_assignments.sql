-- Create table for syncing Bank Statement Party & Occasion assignments across devices and live site
create table if not exists public.bank_statement_assignments (
  tx_id text primary key,
  party text,
  party_key text,
  occasion text,
  updated_at timestamptz not null default now()
);

alter table public.bank_statement_assignments enable row level security;

drop policy if exists "Allow authenticated full access to bank_statement_assignments" on public.bank_statement_assignments;
create policy "Allow authenticated full access to bank_statement_assignments"
  on public.bank_statement_assignments
  for all
  to authenticated
  using (true)
  with check (true);
