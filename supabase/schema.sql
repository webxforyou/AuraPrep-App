-- AuraPrep schema. Run in Supabase Dashboard > SQL Editor. Safe to re-run.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 30),
  created_at timestamptz not null default now()
);

-- one row per student per quiz set / lab: the best score
create table if not exists public.quiz_scores (
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_id text not null check (char_length(item_id) <= 80),
  item_type text not null check (item_type in ('quiz','lab')),
  points integer not null check (points between 0 and 1000),
  max_points integer not null check (max_points between 1 and 1000),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id),
  check (points <= max_points)
);

create table if not exists public.announcements (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.activity_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_key text not null check (char_length(activity_key) <= 120),
  read_at timestamptz not null default now(),
  primary key (user_id, activity_key)
);

-- profile is created automatically at sign-up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data->>'display_name'), 30), ''), 'Student'))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, display_name)
select id, coalesce(nullif(left(trim(raw_user_meta_data->>'display_name'), 30), ''), 'Student') from auth.users
on conflict (id) do nothing;

-- best score only, enforced by the database
create or replace function public.keep_best_score()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.points <= old.points then return null; end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists keep_best_score on public.quiz_scores;
create trigger keep_best_score before update on public.quiz_scores
  for each row execute function public.keep_best_score();

-- totals per student; security_invoker applies the caller's RLS
create or replace view public.leaderboard with (security_invoker = true) as
  select p.id as user_id, p.display_name, sum(s.points)::int as total_points, max(s.updated_at) as last_scored
  from public.profiles p join public.quiz_scores s on s.user_id = p.id
  group by p.id, p.display_name;

alter table public.profiles enable row level security;
alter table public.quiz_scores enable row level security;
alter table public.announcements enable row level security;
alter table public.activity_reads enable row level security;

drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated using (true);

drop policy if exists "scores read" on public.quiz_scores;
create policy "scores read" on public.quiz_scores for select to authenticated using (true);
drop policy if exists "scores insert own" on public.quiz_scores;
create policy "scores insert own" on public.quiz_scores for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "scores update own" on public.quiz_scores;
create policy "scores update own" on public.quiz_scores for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- no write policy: only you (Dashboard) can post announcements
drop policy if exists "announcements read" on public.announcements;
create policy "announcements read" on public.announcements for select to authenticated using (true);

drop policy if exists "reads own select" on public.activity_reads;
create policy "reads own select" on public.activity_reads for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "reads own insert" on public.activity_reads;
create policy "reads own insert" on public.activity_reads for insert to authenticated with check ((select auth.uid()) = user_id);

-- explicit Data API grants (new tables are not exposed automatically)
revoke all on public.profiles, public.quiz_scores, public.announcements, public.activity_reads, public.leaderboard from anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.profiles, public.quiz_scores, public.announcements, public.activity_reads, public.leaderboard to authenticated;
grant insert, update on public.quiz_scores to authenticated;
grant insert on public.activity_reads to authenticated;

-- post an announcement:
-- insert into public.announcements (title, body) values ('Test on Monday', 'Revise electricity.');
