create table public.push_subscriptions(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 endpoint text unique not null check(length(endpoint)<4096),
 keys jsonb not null check(keys ?& array['p256dh','auth'])
);
create index on public.push_subscriptions(user_id);
alter table public.push_subscriptions enable row level security;
create policy own on public.push_subscriptions to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
revoke all on public.push_subscriptions from anon,authenticated;
grant select,insert,delete,update on public.push_subscriptions to authenticated;
grant select,delete on public.push_subscriptions to service_role;

create table public.notification_deliveries(
 subscription_id uuid references public.push_subscriptions on delete cascade,
 event text not null,
 created_at timestamptz not null default now(),
 primary key(subscription_id,event)
);
alter table public.notification_deliveries enable row level security;
revoke all on public.notification_deliveries from anon,authenticated;
grant insert,select,delete on public.notification_deliveries to service_role;
