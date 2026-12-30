-- Reject invalid ordered exercise snapshots before a client can resume them.
create or replace function public.valid_exercises(items jsonb, mode text)
returns boolean language plpgsql immutable set search_path='' as $$
declare
  item jsonb;
  entry jsonb;
  pending boolean := false;
begin
  if jsonb_typeof(items) <> 'array' then return false; end if;
  for item in select jsonb_array_elements(items) loop
    -- New prescriptions store their per-set values separately. Keep legacy validation below.
    if item ? 'kind' then
      if item->>'kind' in ('strength','bodyweight') then
        if jsonb_typeof(item->'series') is distinct from 'array'
          or jsonb_array_length(item->'series') <> (item->>'sets')::numeric
          or item->'seconds' is distinct from 'null'::jsonb then return false; end if;
        for entry in select jsonb_array_elements(item->'series') loop
          if jsonb_typeof(entry->'reps') is distinct from 'number'
            or (entry->>'reps')::numeric < 1 or trunc((entry->>'reps')::numeric) <> (entry->>'reps')::numeric
            or not (entry ? 'kg') or jsonb_typeof(entry->'kg') not in ('number','null')
            or (entry->>'kg')::numeric < 0
            or (item->>'kind'='bodyweight' and entry->'kg' <> 'null'::jsonb) then return false; end if;
        end loop;
      elsif item->>'kind'='run' then
        if jsonb_typeof(item->'seconds') is distinct from 'number' or (item->>'seconds')::numeric <= 0
          or jsonb_typeof(item->'speed') not in ('number','null') or (item->>'speed')::numeric < 0
          or jsonb_typeof(item->'incline') not in ('number','null') then return false; end if;
      else return false; end if;
      if item->'kg' is distinct from 'null'::jsonb or item->'reps' is distinct from 'null'::jsonb then return false; end if;
      item := item || '{"kg":0,"reps":0,"seconds":0}'::jsonb;
    end if;
    if jsonb_typeof(item->'name') is distinct from 'string'
       or length(trim(item->>'name'))=0
       or jsonb_typeof(item->'sets') is distinct from 'number'
       or (item->>'sets')::numeric < 1
       or jsonb_typeof(item->'reps') is distinct from 'number'
       or (item->>'reps')::numeric < 0
       or jsonb_typeof(item->'seconds') is distinct from 'number'
       or (item->>'seconds')::numeric < 0
       or jsonb_typeof(item->'kg') is distinct from 'number'
       or (item->>'kg')::numeric < 0 then return false; end if;
    if item ? 'result' then
      if mode='plan' or pending or coalesce(item->>'result','') not in ('done','skip') then return false; end if;
    else
      pending := true;
    end if;
  end loop;
  return mode='plan' or pending=(mode='active');
end $$;

-- Remember adopted days even after an owner subsequently removes their plan.
alter table public.profiles
  add column starter_weekdays smallint[] not null default '{}';

create function public.apply_starter_routine(
  template jsonb, selected_days smallint[], finish_onboarding boolean
) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  profile public.profiles%rowtype;
  assignment jsonb;
  weekday_number smallint;
  adopted smallint[];
begin
  select * into strict profile from public.profiles
    where user_id = auth.uid() for update;
  if finish_onboarding and profile.step = 11 then return; end if;
  if profile.step <> (case when finish_onboarding then 10 else 11 end) then
    raise exception 'Starter routine unavailable at this onboarding step';
  end if;
  if selected_days is null or cardinality(selected_days) = 0
    or not (selected_days <@ array[0,1,2,3,4,5]::smallint[])
    or array_position(selected_days, null) is not null
    or (finish_onboarding and not (selected_days @> array[0,1,2,3,4,5]::smallint[]))
    or jsonb_typeof(template) is distinct from 'array'
    or jsonb_array_length(template) <> 6 then
    raise exception 'Invalid starter routine';
  end if;

  adopted := profile.starter_weekdays;
  foreach weekday_number in array selected_days loop
    if weekday_number = any(adopted) then continue; end if;
    assignment := template -> weekday_number::integer;
    if (assignment ->> 'weekday')::int is distinct from weekday_number
      or jsonb_array_length(assignment -> 'items') is distinct from
        (array[6,6,5,6,6,5])[weekday_number + 1] then
      raise exception 'Incorrect starter day';
    end if;
    insert into public.plans(user_id, day, weekday, name, items)
      values (profile.user_id, (now() at time zone profile.zone)::date,
        weekday_number, assignment ->> 'name', assignment -> 'items')
      on conflict (user_id, weekday) do nothing;
    adopted := array_append(adopted, weekday_number);
  end loop;
  if finish_onboarding or adopted <> profile.starter_weekdays then
    update public.profiles set starter_weekdays = adopted,
      step = 11, version = version + 1 where id = profile.id;
  end if;
end $$;

revoke all on function public.apply_starter_routine(jsonb, smallint[], boolean) from public, anon;
grant execute on function public.apply_starter_routine(jsonb, smallint[], boolean) to authenticated;
