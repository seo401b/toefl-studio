create table if not exists public.toefl_minutes (
 owner uuid not null references auth.users(id) on delete cascade,
 m integer not null, slots text not null check(slots ~ '^[0-4]{60}$'),primary key(owner,m));
alter table public.toefl_minutes enable row level security;
revoke all on public.toefl_minutes from public,anon,authenticated;
grant select,insert,update on public.toefl_minutes to authenticated;
create policy studio_self on public.toefl_minutes for all to authenticated
 using (owner=(select auth.uid())) with check (owner=(select auth.uid()) and exists (select 1 from public.toefl_notebook where owner=(select auth.uid())));
create or replace function public.toefl_clock(batch jsonb)
returns table(day_key text, seconds_by_area int[]) language plpgsql security invoker set search_path='' as $$
declare who uuid:=auth.uid();
begin
 if who is null or jsonb_array_length(batch)>300 then raise exception 'invalid clock batch';end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,3741));
 insert into public.toefl_minutes as old(owner,m,slots)
 select who,(v->>0)::int,v->>1 from jsonb_array_elements(batch) as t(v)
 where (v->>0)::int between 29000000 and floor(extract(epoch from now())/60)+1
 on conflict(owner,m) do update set slots=(
 select string_agg(case when substr(old.slots,i,1)='0' then substr(excluded.slots,i,1) else substr(old.slots,i,1) end,'' order by i)
 from generate_series(1,60) as z(i));
 return query select to_char(to_timestamp(m::bigint*60) at time zone 'Asia/Seoul','YYYY-MM-DD'),
 array[sum(60-length(replace(slots,'1','')))::int,sum(60-length(replace(slots,'2','')))::int,sum(60-length(replace(slots,'3','')))::int,sum(60-length(replace(slots,'4','')))::int]
 from public.toefl_minutes where owner=who group by 1;
end $$;
revoke all on function public.toefl_clock(jsonb) from public,anon;
grant execute on function public.toefl_clock(jsonb) to authenticated;
create table if not exists public.toefl_clips(
 owner uuid not null references auth.users(id) on delete cascade,
 hash text not null, audio text not null,created_at timestamptz not null default now(),primary key(owner,hash));
alter table public.toefl_clips enable row level security;
revoke all on public.toefl_clips from public,anon,authenticated;
grant select,insert,update on public.toefl_clips to service_role;
create or replace function public.toefl_reserve(task text, engine text, amount integer)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare used bigint; rid uuid; cap constant integer:=8500000; daily bigint; auto_limit constant integer:=750000;
 automatic boolean:=task in ('readingTask','speakingSet','generate','listeningTask','writingTask','buildTask','expressive','auditTask','transferTask');
begin
 perform pg_advisory_xact_lock(81502062);
 select coalesce(sum(usd_micros),0),coalesce(sum(usd_micros) filter(where action in ('readingTask','speakingSet','generate','listeningTask','writingTask','buildTask','expressive','auditTask','transferTask') and created_at>=date_trunc('day',now(),'Asia/Seoul')),0)
 into used,daily from public.toefl_ai_cost;
 if amount>0 and used+amount<=cap and (not automatic or daily+amount<=auto_limit) then
  if not public.toefl_tick() then return jsonb_build_object('limited',true); end if;
  insert into public.toefl_ai_cost(action,model,usd_micros) values(task,engine,amount) returning id into rid;
 end if;
 return jsonb_build_object('id',rid,'used',used,'cap',cap,'daily',daily,'autoCap',auto_limit,'autoLimited',automatic and daily+amount>auto_limit);
end $$;
revoke all on function public.toefl_reserve(text,text,integer) from public,anon,authenticated;
grant execute on function public.toefl_reserve(text,text,integer) to service_role;
