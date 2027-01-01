-- Sprint 1: Core Tables (categories, merchant_rules, transactions) + RLS
-- All monetary amounts are stored as BIGINT (integer Rupiah, no decimals).

create extension if not exists pgcrypto;

-- 1. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null check (type in ('expense', 'income')),
  icon text,
  color text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists categories_user_name_unique_idx
  on public.categories (user_id, lower(name));

create index if not exists categories_user_type_idx
  on public.categories (user_id, type, is_archived);

alter table public.categories enable row level security;

create policy "Users can view own categories"
  on public.categories for select
  using (auth.uid() = user_id);

create policy "Users can insert own categories"
  on public.categories for insert
  with check (auth.uid() = user_id);

create policy "Users can update own categories"
  on public.categories for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own categories"
  on public.categories for delete
  using (auth.uid() = user_id);

-- 2. Merchant Rules (for auto-categorization & transfer detection)
create table if not exists public.merchant_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pattern text not null,
  match_type text not null default 'contains' check (match_type in ('contains', 'regex')),
  category_id uuid not null references public.categories(id) on delete cascade,
  force_tx_type text check (force_tx_type in ('expense', 'income', 'transfer')),
  priority integer not null default 100,
  created_at timestamptz not null default now()
);

create index if not exists merchant_rules_user_priority_idx
  on public.merchant_rules (user_id, priority asc);

alter table public.merchant_rules enable row level security;

create policy "Users can view own merchant rules"
  on public.merchant_rules for select
  using (auth.uid() = user_id);

create policy "Users can insert own merchant rules"
  on public.merchant_rules for insert
  with check (auth.uid() = user_id);

create policy "Users can update own merchant rules"
  on public.merchant_rules for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own merchant rules"
  on public.merchant_rules for delete
  using (auth.uid() = user_id);

-- 3. Transactions
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('expense', 'income', 'transfer')),
  amount bigint not null check (amount > 0),
  category_id uuid references public.categories(id) on delete set null,
  merchant text not null default '',
  note text,
  source text not null default 'manual' check (source in ('email', 'manual', 'shortcut')),
  status text not null default 'confirmed' check (status in ('confirmed', 'needs_review')),
  occurred_at timestamptz not null default now(),
  email_id text unique,
  bank_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists transactions_user_occurred_at_idx
  on public.transactions (user_id, occurred_at desc);

create index if not exists transactions_user_type_occurred_at_idx
  on public.transactions (user_id, type, occurred_at desc);

create index if not exists transactions_user_status_idx
  on public.transactions (user_id, status);

alter table public.transactions enable row level security;

create policy "Users can view own transactions"
  on public.transactions for select
  using (auth.uid() = user_id);

create policy "Users can insert own transactions"
  on public.transactions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own transactions"
  on public.transactions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own transactions"
  on public.transactions for delete
  using (auth.uid() = user_id);

-- 4. Updated-at trigger for transactions
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists transactions_set_updated_at on public.transactions;
create trigger transactions_set_updated_at
  before update on public.transactions
  for each row
  execute function public.set_updated_at();

-- 5. Helper RPC to seed default Kasaku categories for the authenticated user
create or replace function public.seed_default_categories()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.categories (user_id, name, type, icon)
  values
    (v_user_id, 'Makan', 'expense', 'utensils'),
    (v_user_id, 'Transport', 'expense', 'car'),
    (v_user_id, 'Belanja', 'expense', 'shopping-bag'),
    (v_user_id, 'Tagihan', 'expense', 'receipt'),
    (v_user_id, 'Hiburan', 'expense', 'sparkles'),
    (v_user_id, 'Kesehatan', 'expense', 'heart-pulse'),
    (v_user_id, 'Lainnya', 'expense', 'circle-dot'),
    (v_user_id, 'Gaji', 'income', 'briefcase'),
    (v_user_id, 'Bonus', 'income', 'gift'),
    (v_user_id, 'Pemasukan Lainnya', 'income', 'wallet')
  on conflict (user_id, lower(name)) do nothing;
end;
$$;
