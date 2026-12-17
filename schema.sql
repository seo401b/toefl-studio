create table public.toefl_notebook (
 owner uuid primary key references auth.users(id) on delete cascade,
 payload jsonb not null default '{}', rev integer not null default 0
);
alter table public.toefl_notebook enable row level security;
revoke all on public.toefl_notebook from public,anon,authenticated;
grant select,update(payload,rev) on public.toefl_notebook to authenticated;
create policy own_read on public.toefl_notebook for select to authenticated using ((select auth.uid())=owner);
create policy own_edit on public.toefl_notebook for update to authenticated using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
create table public.toefl_usage(day date primary key, calls int not null);
alter table public.toefl_usage enable row level security;
revoke all on public.toefl_usage from public,anon,authenticated;
grant select,insert,update on public.toefl_usage to service_role;
create function public.toefl_tick() returns boolean language sql security invoker set search_path='' as $$
with u as (insert into public.toefl_usage values ((now() at time zone 'Asia/Seoul')::date,1)
on conflict(day) do update set calls=public.toefl_usage.calls+1 where public.toefl_usage.calls<60 returning calls) select exists(select from u)
$$;
revoke all on function public.toefl_tick() from public,anon,authenticated;
grant execute on function public.toefl_tick() to service_role;