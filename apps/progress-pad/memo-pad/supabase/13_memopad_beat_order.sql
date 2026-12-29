-- The order each person drags the beats into in the Mix tab, one row per genre (Dec 2026).
-- Run once in the production Supabase project. Without it the order is still kept, but only on each device.
create table if not exists public.memopad_beat_order (
  user_id uuid not null references auth.users (id) on delete cascade,
  genre text not null,
  beats jsonb, -- beat ids in order; null = back to MemoPad's own order
  updated_at timestamptz not null default now(),
  primary key (user_id, genre)
);
alter table public.memopad_beat_order enable row level security;
grant select, insert, update, delete on public.memopad_beat_order to authenticated;
drop policy if exists "memopad beat order: your own" on public.memopad_beat_order;
create policy "memopad beat order: your own" on public.memopad_beat_order for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
