-- Sprint 3: Ingest, Failed Emails, and Scoped API Tokens + RLS

-- 1. Failed Emails (fail-safe queue for unparsed bank emails)
create table if not exists public.failed_emails (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email_id text not null unique,
  sender text not null default '',
  subject text not null default '',
  body_snippet text not null default '' check (char_length(body_snippet) <= 4000),
  error_reason text not null default 'unmatched_parser',
  status text not null default 'pending' check (status in ('pending', 'resolved', 'ignored')),
  received_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists failed_emails_user_status_idx
  on public.failed_emails (user_id, status, received_at desc);

alter table public.failed_emails enable row level security;

create policy "Users can view own failed emails"
  on public.failed_emails for select
  using (auth.uid() = user_id);

create policy "Users can insert own failed emails"
  on public.failed_emails for insert
  with check (auth.uid() = user_id);

create policy "Users can update own failed emails"
  on public.failed_emails for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own failed emails"
  on public.failed_emails for delete
  using (auth.uid() = user_id);

-- 2. Link resolved failed_emails to transactions
alter table public.transactions
  add column if not exists failed_email_id uuid references public.failed_emails(id) on delete set null;

-- 3. Scoped API Tokens (stores SHA-256 hash only, never plaintext)
create table if not exists public.api_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) <= 80),
  token_hash text not null unique,
  scope text not null check (scope in ('ingest', 'summary', 'quick_add')),
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists api_tokens_user_scope_idx
  on public.api_tokens (user_id, scope, revoked_at);

alter table public.api_tokens enable row level security;

create policy "Users can view own api tokens"
  on public.api_tokens for select
  using (auth.uid() = user_id);

create policy "Users can insert own api tokens"
  on public.api_tokens for insert
  with check (auth.uid() = user_id);

create policy "Users can update own api tokens"
  on public.api_tokens for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own api tokens"
  on public.api_tokens for delete
  using (auth.uid() = user_id);
