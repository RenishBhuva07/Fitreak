-- Add nullable E.164 mobile_number to profiles without affecting existing rows.
alter table public.profiles
  add column if not exists mobile_number text;

alter table public.profiles
  drop constraint if exists profiles_mobile_number_e164_check;

alter table public.profiles
  add constraint profiles_mobile_number_e164_check
  check (mobile_number is null or mobile_number ~ '^\+[1-9][0-9]{5,14}$');

-- Preserve mobile_number in atomic profile/goal-history saves unless explicitly provided.
create or replace function public.save_profile_with_goal_history(
  profile_id uuid,
  expected_version integer,
  goal_day date,
  fields jsonb
) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  current_profile public.profiles%rowtype;
  updated_profile public.profiles%rowtype;
  inserted_goal public.goal_history%rowtype;
  record_goal boolean := false;
begin
  select * into strict current_profile
  from public.profiles
  where id = profile_id and user_id = auth.uid()
  for update;

  if current_profile.version <> expected_version then
    raise exception 'Conflict';
  end if;

  update public.profiles
  set
    name = coalesce(fields ->> 'name', name),
    height = coalesce((fields ->> 'height')::numeric, height),
    objective = coalesce(fields ->> 'objective', objective),
    target = coalesce((fields ->> 'target')::numeric, target),
    water = coalesce((fields ->> 'water')::integer, water),
    calories = coalesce((fields ->> 'calories')::integer, calories),
    focus = coalesce(
      (select array_agg(elem) from jsonb_array_elements_text(fields -> 'focus') as elem),
      focus
    ),
    step = coalesce((fields ->> 'step')::integer, step),
    theme = coalesce(fields ->> 'theme', theme),
    sound = coalesce((fields ->> 'sound')::boolean, sound),
    vibrate = coalesce((fields ->> 'vibrate')::boolean, vibrate),
    reduce = coalesce((fields ->> 'reduce')::boolean, reduce),
    zone = coalesce(fields ->> 'zone', zone),
    alerts = coalesce(fields -> 'alerts', alerts),
    mobile_number = case
      when fields ? 'mobile_number' then nullif(fields ->> 'mobile_number', '')
      else mobile_number
    end,
    version = current_profile.version + 1
  where id = profile_id and user_id = auth.uid()
  returning * into strict updated_profile;

  if updated_profile.step = 11
    and updated_profile.water > 0
    and updated_profile.calories > 0
    and (
      updated_profile.water is distinct from current_profile.water
      or updated_profile.calories is distinct from current_profile.calories
      or not exists (
        select 1 from public.goal_history g where g.user_id = updated_profile.user_id
      )
    ) then
    record_goal := true;
    insert into public.goal_history (user_id, day, water, calories)
    values (updated_profile.user_id, goal_day, updated_profile.water, updated_profile.calories)
    returning * into strict inserted_goal;
  end if;

  return jsonb_build_object(
    'profile', to_jsonb(updated_profile),
    'goal_history', case when record_goal then to_jsonb(inserted_goal) else null end
  );
end $$;
