-- Reject invalid ordered exercise snapshots before a client can resume them.
create function public.valid_exercises(items jsonb, mode text)
returns boolean language plpgsql immutable set search_path='' as $$
declare
  item jsonb;
  pending boolean := false;
begin
  if jsonb_typeof(items) <> 'array' then return false; end if;
  for item in select jsonb_array_elements(items) loop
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
alter table public.plans add constraint valid_plan check(public.valid_exercises(items,'plan') and length(trim(name))>0);
alter table public.sessions add constraint valid_session check(public.valid_exercises(items,case when finished is null then 'active' else 'final' end));
alter table public.profiles add constraint six_focus_days check(cardinality(focus)=6);
alter table public.supplements add constraint schedule_array check(jsonb_typeof(history)='array');
alter table public.intakes add constraint whole_minutes check(extract(second from slot)=0 and slot<'24:00'::time);
alter table public.meals add constraint meal_contents check(jsonb_typeof(foods)='array' and length(trim(name))>0);
