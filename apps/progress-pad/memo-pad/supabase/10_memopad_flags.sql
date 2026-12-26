-- MemoPad switches (Dec 2026, playlist launch): Kheron's admin page /memo-pad/flags turns features on, off or "locked".
-- Run once in each Supabase project (production and the staging branch). Each keeps its own switches.
-- Without these tables MemoPad still works: it uses the defaults in lib/flags.ts.

-- who may change the switches (add Kheron's user id after running this; see the last line)
create table if not exists public.memopad_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.memopad_admins enable row level security;
grant select on public.memopad_admins to authenticated;
drop policy if exists "memopad admins: see yourself" on public.memopad_admins;
create policy "memopad admins: see yourself" on public.memopad_admins for select to authenticated using (user_id = (select auth.uid()));

-- the switches: one row per changed feature (rows only exist where the admin changed the default),
-- plus settings such as launch_tracks (the launch playlist's track ids) and track_speeds in value
create table if not exists public.memopad_flags (
  key text primary key,
  state text not null default 'on' check (state in ('on', 'off', 'locked')),
  value jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
alter table public.memopad_flags enable row level security;
grant select on public.memopad_flags to anon, authenticated;
grant insert, update, delete on public.memopad_flags to authenticated;
drop policy if exists "memopad flags: everyone reads" on public.memopad_flags;
create policy "memopad flags: everyone reads" on public.memopad_flags for select to anon, authenticated using (true);
drop policy if exists "memopad flags: admins write" on public.memopad_flags;
create policy "memopad flags: admins write" on public.memopad_flags for all to authenticated
  using (exists (select 1 from public.memopad_admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.memopad_admins a where a.user_id = (select auth.uid())));

-- then make Kheron an admin (find the id in Authentication > Users):
-- insert into public.memopad_admins (user_id) values ('<Kheron''s user id>') on conflict do nothing;
