-- Each person's own changes to the genres and beats (renamed, muted, archived, deleted), and why people delete accounts (Dec 2026).
-- Run once in each Supabase project (production and staging). Until then the changes are kept on each device only,
-- and deleting an account still works but the reason is not kept.
create table if not exists public.memopad_user_beats (
  user_id uuid primary key references auth.users (id) on delete cascade,
  prefs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.memopad_user_beats enable row level security;
grant select, insert, update, delete on public.memopad_user_beats to authenticated;
drop policy if exists "memopad user beats: your own" on public.memopad_user_beats;
create policy "memopad user beats: your own" on public.memopad_user_beats for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- No user id or email here: the account is gone. Only the server (secret key) can write or read it.
create table if not exists public.memopad_delete_reasons (
  id bigint generated always as identity primary key,
  reason text not null,
  created_at timestamptz not null default now()
);
alter table public.memopad_delete_reasons enable row level security;
revoke all on public.memopad_delete_reasons from anon, authenticated;
grant select, insert on public.memopad_delete_reasons to service_role;
