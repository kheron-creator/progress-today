-- Copied triggers clean-up. STAGING ONLY (production is not part of this fix).
--
-- Until 28 Dec 2026 MemoPad's introduction offered a list taken from one person's own trigger library, and could tick
-- it for a new account while that person's data was still open in the same browser. This finds what that left behind.
--
-- A row counts as copied only if ALL of these are true:
--   * the introduction made it: no source_key, and 20 or more listed names were added in the same second
--     (someone ticking a few for themselves is left alone)
--   * it has never been used: never ticked off, never planned by hand, not in a scenario, no link added
--   * it is not in the source account (put its email in the first line)
--
-- Step 1 lists the rows. Read the list. Only then change `rollback` to `commit` at the end to really delete them.
begin;

create temp table src on commit drop as select id from auth.users where email in ('SOURCE-ACCOUNT-EMAIL');
create temp table listed(name text) on commit drop;
insert into listed values
('drink water'),('take 5 minutes of stillness'),('do a 2-minute breathing exercise'),('listen to affirmations'),('get 10 minutes of sunlight or fresh air'),('cook breakfast'),('the alignment hour'),('have a prayerful moment'),('bible study'),('listen to gospel'),('learn the lord''s prayer'),('pray: relationship (our father)'),('pray: worship (hallowed be your name)'),('pray: surrender (your will be done)'),('pray: provision (daily bread)'),('pray: forgiveness (forgive as i forgive)'),('pray: protection (deliver us from evil)'),('pray: praise (yours is the glory)'),('10 push-ups'),('25 push-ups x 4'),('stretch for 5 minutes'),('exercise'),('gym weights'),('squash'),('take the stairs'),('cook a healthy meal'),('get a trim'),('sort tasks with the eisenhower matrix'),('start a 25-minute pomodoro focus block'),('take a 5-minute pomodoro break'),('lock in 1 win'),('check time blocks'),('check diary and events'),('close unnecessary tabs'),('after dinner: one main task'),('follow up one lead'),('phone a client'),('review recent meeting action points'),('admin in transit'),('create some content'),('edit content'),('filtering'),('captioning'),('scheduling'),('money management'),('tidy up'),('laundry'),('tidy up the car'),('clean the car'),('family time'),('check in with a family member or friend'),('schedule time with a friend this week'),('give someone a genuine compliment'),('do one random act of kindness'),('act of service'),('set a boundary between work and home time'),('read for 10 minutes'),('learn something new for 10 minutes'),('learn claude code'),('scrabble'),('chess'),('write down 3 wins from today'),('close instagram and choose to journal'),('rate my six pillars'),('wind down screens 30 minutes before bed');

create temp table copied on commit drop as
with batch as (
  select t.*, count(*) over (partition by t.user_id, date_trunc('second', t.created_at)) as n
  from public.triggers t join listed l on l.name = lower(trim(t.name))
  where t.source_key is null and t.user_id not in (select id from src)
)
select b.id, b.user_id, b.name, b.created_at from batch b
where b.n >= 20
  and not exists (select 1 from public.date_trigger_states s where s.trigger_id = b.id)
  and not exists (select 1 from public.scenario_triggers s where s.trigger_id = b.id)
  and not exists (select 1 from public.date_assignments a where a.trigger_id = b.id and a.created_at > b.created_at + interval '1 minute')
  and to_jsonb(b) ->> 'link' is null;

-- Step 2: delete them (planned days that came with them go first)
delete from public.date_assignments a using copied c where a.trigger_id = c.id;
delete from public.triggers t using copied c where t.id = c.id;

-- what was (or would be) deleted
select u.email, c.name, c.created_at from copied c join auth.users u on u.id = c.user_id order by u.email, c.name;

rollback; -- change to: commit;
