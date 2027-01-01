create table if not exists public.remembered_foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version > 0),
  name text not null check (length(btrim(name)) > 0 and length(name) <= 500),
  kcal numeric not null check (kcal >= 0),
  quantity numeric not null check (quantity > 0),
  unit text not null check (length(btrim(unit)) > 0 and length(unit) <= 40),
  category text not null default '' check (length(category) <= 60)
);

alter table public.remembered_foods enable row level security;
revoke all on public.remembered_foods from anon, authenticated;
grant select, insert, update, delete on public.remembered_foods to authenticated;
grant select on public.remembered_foods to service_role;

create policy own on public.remembered_foods
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create unique index if not exists remembered_foods_user_name_uidx
  on public.remembered_foods (user_id, lower(btrim(name)));

create index if not exists remembered_foods_user_updated_idx
  on public.remembered_foods (user_id, updated_at desc, id);

create trigger guard before update on public.remembered_foods
  for each row execute function public.check_version();

create or replace function public.touch_remembered_food_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger touch_remembered_foods_updated_at
  before update on public.remembered_foods
  for each row execute function public.touch_remembered_food_updated_at();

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
  'remembered_foods', (select coalesce(jsonb_agg(t order by updated_at desc, id), '[]') from public.remembered_foods t where user_id = auth.uid()),
  'supplements', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.supplements t where user_id = auth.uid()),
  'intakes', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.intakes t where user_id = auth.uid()),
  'weights', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.weights t where user_id = auth.uid()),
  'treadmill', (select coalesce(jsonb_agg(t order by created_at desc, id), '[]') from public.treadmill t where user_id = auth.uid())
)
$$;
