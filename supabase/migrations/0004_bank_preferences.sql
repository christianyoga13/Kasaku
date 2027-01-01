-- Bank Source Preferences (show/hide specific banks across Dashboard, Transactions, and Reports) + RLS

create table if not exists public.bank_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bank_name text not null check (char_length(bank_name) <= 80),
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists bank_preferences_user_name_unique_idx
  on public.bank_preferences (user_id, lower(bank_name));

create index if not exists bank_preferences_user_enabled_idx
  on public.bank_preferences (user_id, is_enabled);

alter table public.bank_preferences enable row level security;

create policy "Users can view own bank preferences"
  on public.bank_preferences for select
  using (auth.uid() = user_id);

create policy "Users can insert own bank preferences"
  on public.bank_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users can update own bank preferences"
  on public.bank_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own bank preferences"
  on public.bank_preferences for delete
  using (auth.uid() = user_id);

drop trigger if exists bank_preferences_set_updated_at on public.bank_preferences;
create trigger bank_preferences_set_updated_at
  before update on public.bank_preferences
  for each row
  execute function public.set_updated_at();
