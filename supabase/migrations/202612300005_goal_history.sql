create table if not exists public.goal_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  version integer not null default 1 check (version > 0),
  water integer not null check (water > 0),
  calories integer not null check (calories > 0)
);

alter table public.goal_history enable row level security;
revoke all on public.goal_history from anon, authenticated;
grant select, insert on public.goal_history to authenticated;
grant select on public.goal_history to service_role;

create policy own on public.goal_history
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index if not exists goal_history_user_day_idx
  on public.goal_history (user_id, day desc, created_at desc);

create trigger guard before update on public.goal_history
  for each row execute function public.check_version();

insert into public.goal_history (user_id, day, water, calories)
select p.user_id, p.day, p.water, p.calories
from public.profiles p
where p.step = 11
  and p.water > 0
  and p.calories > 0
  and not exists (
    select 1 from public.goal_history g where g.user_id = p.user_id
  );

create or replace function public.snapshot() returns jsonb
language sql stable security invoker set search_path = '' as $$
select jsonb_build_object(
  'profiles', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.profiles t where user_id = auth.uid()),
  'goal_history', (select coalesce(jsonb_agg(t order by day desc, created_at desc, id), '[]') from public.goal_history t where user_id = auth.uid()),
  'plans', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.plans t where user_id = auth.uid()),
  'sessions', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.sessions t where user_id = auth.uid()),
  'recoveries', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.recoveries t where user_id = auth.uid()),
  'water', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.water t where user_id = auth.uid()),
  'nutrition', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.nutrition t where user_id = auth.uid()),
  'meals', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.meals t where user_id = auth.uid()),
  'supplements', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.supplements t where user_id = auth.uid()),
  'intakes', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.intakes t where user_id = auth.uid()),
  'weights', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.weights t where user_id = auth.uid()),
  'treadmill', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.treadmill t where user_id = auth.uid())
)
$$;
