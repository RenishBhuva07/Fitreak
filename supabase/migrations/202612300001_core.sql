create function public.check_version() returns trigger language plpgsql set search_path='' as $$
begin
 if new.version <> old.version+1 or new.user_id<>old.user_id or new.id<>old.id or new.created_at<>old.created_at then raise exception 'Conflict'; end if;
 if tg_table_name='profiles' then
   if old.step=11 and (old.baseline<>new.baseline or new.step<>11) then raise exception 'Baseline locked'; end if;
 end if;
 return new;
end $$;

create table public.profiles (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 day date not null,
 created_at timestamptz not null default now(),
 version integer not null default 1 check(version>0),
 unique(user_id),
 name text not null,
 height numeric not null,
 baseline numeric not null,
 objective text not null,
 target numeric not null check(target>=0),
 water integer not null,
 calories integer not null,
 focus text[] not null,
 step int not null check(step between 0 and 11),
 theme text not null check(theme in ('mint','volt')),
 sound boolean not null,
 vibrate boolean not null,
 reduce boolean not null,
 zone text not null,
 alerts jsonb not null check(jsonb_typeof(alerts)='object'),check(step<11 or (length(trim(name))>0 and baseline>0 and height>0 and water>0 and calories>0))
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon,authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select on public.profiles to service_role;
create policy own on public.profiles for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index on public.profiles(user_id,day desc);
create trigger guard before update on public.profiles for each row execute function public.check_version();

create table public.plans (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 day date not null,
 created_at timestamptz not null default now(),
 version integer not null default 1 check(version>0),
 weekday int not null check(weekday between 0 and 5),unique(user_id,weekday),
 name text not null,
 items jsonb not null check(jsonb_typeof(items)='array')
);
alter table public.plans enable row level security;
revoke all on public.plans from anon,authenticated;
grant select,insert,update,delete on public.plans to authenticated;
grant select on public.plans to service_role;
create policy own on public.plans for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index on public.plans(user_id,day desc);
create trigger guard before update on public.plans for each row execute function public.check_version();

create table public.sessions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 day date not null,
 created_at timestamptz not null default now(),
 version integer not null default 1 check(version>0),
 name text not null,
 items jsonb not null check(jsonb_array_length(items)>0),
 finished timestamptz,check(extract(isodow from day)<7)
);
alter table public.sessions enable row level security;
revoke all on public.sessions from anon,authenticated;
grant select,insert,update,delete on public.sessions to authenticated;
grant select on public.sessions to service_role;
create policy own on public.sessions for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index on public.sessions(user_id,day desc);
create trigger guard before update on public.sessions for each row execute function public.check_version();

create table public.recoveries (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 day date not null,
 created_at timestamptz not null default now(),
 version integer not null default 1 check(version>0),
 unique(user_id,day),check(extract(isodow from day)=7)
);
alter table public.recoveries enable row level security;
revoke all on public.recoveries from anon,authenticated;
grant select,insert,update,delete on public.recoveries to authenticated;
grant select on public.recoveries to service_role;
create policy own on public.recoveries for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index on public.recoveries(user_id,day desc);
create trigger guard before update on public.recoveries for each row execute function public.check_version();

create table public.water (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 day date not null,
 created_at timestamptz not null default now(),
 version integer not null default 1 check(version>0),
 ml int not null check(ml>0)
);
alter table public.water enable row level security;
revoke all on public.water from anon,authenticated;
grant select,insert,update,delete on public.water to authenticated;
grant select on public.water to service_role;
create policy own on public.water for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index on public.water(user_id,day desc);
create trigger guard before update on public.water for each row execute function public.check_version();

create table public.nutrition (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 day date not null,
 created_at timestamptz not null default now(),
 version integer not null default 1 check(version>0),
 name text not null check(length(trim(name))>0),
 kcal numeric not null check(kcal>=0),
 quantity numeric not null check(quantity>0),
 unit text not null,
 category text not null
);
alter table public.nutrition enable row level security;
revoke all on public.nutrition from anon,authenticated;
grant select,insert,update,delete on public.nutrition to authenticated;
grant select on public.nutrition to service_role;
create policy own on public.nutrition for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index on public.nutrition(user_id,day desc);
create trigger guard before update on public.nutrition for each row execute function public.check_version();

create table public.meals (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 day date not null,
 created_at timestamptz not null default now(),
 version integer not null default 1 check(version>0),
 name text not null,
 foods jsonb not null check(jsonb_array_length(foods)>0)
);
alter table public.meals enable row level security;
revoke all on public.meals from anon,authenticated;
grant select,insert,update,delete on public.meals to authenticated;
grant select on public.meals to service_role;
create policy own on public.meals for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index on public.meals(user_id,day desc);
create trigger guard before update on public.meals for each row execute function public.check_version();

create table public.supplements (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 day date not null,
 created_at timestamptz not null default now(),
 version integer not null default 1 check(version>0),
 name text not null check(length(trim(name))>0),
 dose text not null,
 history jsonb not null check(jsonb_array_length(history)>0),
 archived boolean not null,
 remind boolean not null,unique(user_id,id)
);
alter table public.supplements enable row level security;
revoke all on public.supplements from anon,authenticated;
grant select,insert,update,delete on public.supplements to authenticated;
grant select on public.supplements to service_role;
create policy own on public.supplements for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index on public.supplements(user_id,day desc);
create trigger guard before update on public.supplements for each row execute function public.check_version();

create table public.intakes (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 day date not null,
 created_at timestamptz not null default now(),
 version integer not null default 1 check(version>0),
 supplement_id uuid not null,
 slot time not null,
 foreign key(user_id,supplement_id) references public.supplements(user_id,id) on delete cascade,unique(user_id,day,supplement_id,slot)
);
alter table public.intakes enable row level security;
revoke all on public.intakes from anon,authenticated;
grant select,insert,update,delete on public.intakes to authenticated;
grant select on public.intakes to service_role;
create policy own on public.intakes for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index on public.intakes(user_id,day desc);
create trigger guard before update on public.intakes for each row execute function public.check_version();

create table public.weights (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 day date not null,
 created_at timestamptz not null default now(),
 version integer not null default 1 check(version>0),
 kg numeric not null check(kg>0),
 measured timestamptz not null
);
alter table public.weights enable row level security;
revoke all on public.weights from anon,authenticated;
grant select,insert,update,delete on public.weights to authenticated;
grant select on public.weights to service_role;
create policy own on public.weights for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index on public.weights(user_id,day desc);
create trigger guard before update on public.weights for each row execute function public.check_version();

create table public.treadmill (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 day date not null,
 created_at timestamptz not null default now(),
 version integer not null default 1 check(version>0),
 minutes numeric not null check(minutes>0),
 kcal numeric not null check(kcal>=0),
 distance numeric check(distance>=0),
 speed numeric check(speed>=0),
 incline numeric
);
alter table public.treadmill enable row level security;
revoke all on public.treadmill from anon,authenticated;
grant select,insert,update,delete on public.treadmill to authenticated;
grant select on public.treadmill to service_role;
create policy own on public.treadmill for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index on public.treadmill(user_id,day desc);
create trigger guard before update on public.treadmill for each row execute function public.check_version();
create unique index one_active_session on public.sessions(user_id) where finished is null;
create function public.snapshot() returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object(
 'profiles',(select coalesce(jsonb_agg(t order by created_at desc,id),'[]') from public.profiles t where user_id=auth.uid()),
 'plans',(select coalesce(jsonb_agg(t order by created_at desc,id),'[]') from public.plans t where user_id=auth.uid()),
 'sessions',(select coalesce(jsonb_agg(t order by created_at desc,id),'[]') from public.sessions t where user_id=auth.uid()),
 'recoveries',(select coalesce(jsonb_agg(t order by created_at desc,id),'[]') from public.recoveries t where user_id=auth.uid()),
 'water',(select coalesce(jsonb_agg(t order by created_at desc,id),'[]') from public.water t where user_id=auth.uid()),
 'nutrition',(select coalesce(jsonb_agg(t order by created_at desc,id),'[]') from public.nutrition t where user_id=auth.uid()),
 'meals',(select coalesce(jsonb_agg(t order by created_at desc,id),'[]') from public.meals t where user_id=auth.uid()),
 'supplements',(select coalesce(jsonb_agg(t order by created_at desc,id),'[]') from public.supplements t where user_id=auth.uid()),
 'intakes',(select coalesce(jsonb_agg(t order by created_at desc,id),'[]') from public.intakes t where user_id=auth.uid()),
 'weights',(select coalesce(jsonb_agg(t order by created_at desc,id),'[]') from public.weights t where user_id=auth.uid()),
 'treadmill',(select coalesce(jsonb_agg(t order by created_at desc,id),'[]') from public.treadmill t where user_id=auth.uid())
)
$$;
revoke execute on function public.snapshot() from public,anon;
grant execute on function public.snapshot() to authenticated;
