-- Where each person left each voice track (7c, Dec 2026), so a track resumes on any device.
-- Without this table MemoPad still resumes on the same device (localStorage).
create table if not exists public.memopad_positions (
  user_id uuid not null references auth.users (id) on delete cascade,
  memo_id uuid not null,
  pos real not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, memo_id)
);
alter table public.memopad_positions enable row level security;
grant select, insert, update, delete on public.memopad_positions to authenticated;
drop policy if exists "memopad positions: your own" on public.memopad_positions;
create policy "memopad positions: your own" on public.memopad_positions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
