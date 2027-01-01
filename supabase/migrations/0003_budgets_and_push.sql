-- Sprint 4: Budgets, Notification Deduplication Logs, and Web Push Subscriptions + RLS

-- 1. Budgets (monthly per category + global daily limit)
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade,
  period_month text not null,
  amount bigint not null check (amount > 0),
  budget_type text not null check (budget_type in ('category_monthly', 'daily_limit')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budgets_type_category_check check (
    (budget_type = 'category_monthly' and category_id is not null) or
    (budget_type = 'daily_limit' and category_id is null)
  )
);

create unique index if not exists budgets_category_monthly_unique_idx
  on public.budgets (user_id, category_id, period_month)
  where budget_type = 'category_monthly';

create unique index if not exists budgets_daily_limit_unique_idx
  on public.budgets (user_id, period_month)
  where budget_type = 'daily_limit';

create index if not exists budgets_user_period_idx
  on public.budgets (user_id, period_month, budget_type);

alter table public.budgets enable row level security;

create policy "Users can view own budgets"
  on public.budgets for select
  using (auth.uid() = user_id);

create policy "Users can insert own budgets"
  on public.budgets for insert
  with check (auth.uid() = user_id);

create policy "Users can update own budgets"
  on public.budgets for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own budgets"
  on public.budgets for delete
  using (auth.uid() = user_id);

drop trigger if exists budgets_set_updated_at on public.budgets;
create trigger budgets_set_updated_at
  before update on public.budgets
  for each row
  execute function public.set_updated_at();

-- 2. Notification Logs (strict deduplication: max 1x per threshold per period)
create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_key text not null,
  event_type text not null check (event_type in ('budget_80', 'budget_100', 'daily_limit', 'income')),
  message text not null,
  sent_at timestamptz not null default now()
);

create unique index if not exists notification_logs_user_event_unique_idx
  on public.notification_logs (user_id, event_key);

alter table public.notification_logs enable row level security;

create policy "Users can view own notification logs"
  on public.notification_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own notification logs"
  on public.notification_logs for insert
  with check (auth.uid() = user_id);

-- 3. Push Subscriptions (Web Push VAPID per device)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_active_idx
  on public.push_subscriptions (user_id, is_active);

alter table public.push_subscriptions enable row level security;

create policy "Users can view own push subscriptions"
  on public.push_subscriptions for select
  using (auth.uid() = user_id);

create policy "Users can insert own push subscriptions"
  on public.push_subscriptions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own push subscriptions"
  on public.push_subscriptions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own push subscriptions"
  on public.push_subscriptions for delete
  using (auth.uid() = user_id);
