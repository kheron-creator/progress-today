-- Playlists belong to the person who has them (Dec 2026). Every row is one person's own playlist: a shared playlist
-- (a link, or The Six Pillars) becomes a new row for whoever receives it, so renaming, editing or deleting it
-- never touches the original or anyone else's copy, and later changes to the original don't reach the copies.
-- Run once in each Supabase project (production and the staging branch).
-- Without this table MemoPad still works: playlists then stay on the device they were made on.
create table if not exists public.memopad_playlists (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  name text not null,
  items jsonb not null default '[]'::jsonb,
  source text, -- 'launch' = this person's copy of The Six Pillars
  deleted boolean not null default false, -- kept, so a deleted playlist doesn't come back from another device
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.memopad_playlists enable row level security;
grant select, insert, update, delete on public.memopad_playlists to authenticated;
drop policy if exists "memopad playlists: your own" on public.memopad_playlists;
create policy "memopad playlists: your own" on public.memopad_playlists for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
