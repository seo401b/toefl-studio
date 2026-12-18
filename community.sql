-- Oti migration after studio-upgrade.sql. Run once.
begin;
create schema studio_private;
revoke all on schema studio_private from public,anon,authenticated;
create table studio_private.members(
 id uuid primary key references auth.users on delete cascade, policy text not null,
 joined timestamptz default now(), suspended boolean not null default false, manager boolean not null default false);
create table studio_private.flags(registration boolean not null default false,singleton boolean primary key check(singleton),enabled boolean not null default false,
 cap int not null default 0 check(cap between 0 and 8500000),daily int not null default 750000);
insert into studio_private.flags(singleton,enabled,cap) values(true,true,8500000);
insert into studio_private.members(id,policy,manager) select owner,'v1',true from public.toefl_notebook where (select count(*) from public.toefl_notebook)=1;
create table studio_private.original as select * from public.toefl_notebook;

alter table studio_private.original add foreign key(owner) references auth.users(id) on delete cascade;
grant usage on schema studio_private to service_role;
grant select,delete on studio_private.original,public.toefl_notebook to service_role;
create table studio_private.reports(id uuid primary key default gen_random_uuid(),owner uuid references auth.users on delete cascade,
 body text check(length(trim(body)) between 1 and 1000),created_at timestamptz default now(),closed boolean default false);
create table studio_private.audit(actor uuid references auth.users on delete set null,action text,target uuid,logged timestamptz default now());
alter table public.toefl_ai_cost add column member uuid references auth.users on delete set null,add column bucket text,add column fingerprint text;
create index usage_by_member on public.toefl_ai_cost(member,created_at);
create table public.study_records(owner uuid references auth.users on delete cascade,kind text check(length(kind) between 1 and 80),payload jsonb not null check(octet_length(payload::text)<8000000),rev int not null default 1,primary key(owner,kind));
insert into public.study_records(owner,kind,payload) select owner,key,value from studio_private.original cross join lateral jsonb_each(payload);
do $$ begin if exists(select 1 from studio_private.original o where o.payload is distinct from coalesce((select jsonb_object_agg(kind,payload) from public.study_records r where r.owner=o.owner),'{}')) then raise exception 'migration mismatch';end if;end $$;
alter table public.study_records enable row level security;
revoke all on public.study_records from public,anon,authenticated;
grant select on public.study_records to authenticated,service_role;
revoke all on public.toefl_notebook from authenticated;
revoke update(payload,rev) on public.toefl_notebook from authenticated;
create function public.studio_active() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from studio_private.members where id=auth.uid() and not suspended and policy='v1') and exists(select from auth.sessions where id=(auth.jwt()->>'session_id')::uuid and user_id=auth.uid())
$$;
create policy read_records on public.study_records for select to authenticated using(owner=(select auth.uid()) and (select public.studio_active()));
drop policy studio_self on public.toefl_minutes;
create policy self_clock on public.toefl_minutes for all to authenticated using(owner=(select auth.uid()) and (select public.studio_active())) with check(owner=(select auth.uid()) and (select public.studio_active()));
create function public.join_studio(policy text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not (select registration from studio_private.flags) and not exists(select from studio_private.members where id=auth.uid()) then raise exception 'registration closed';end if;
 if not exists(select from auth.identities where user_id=auth.uid() and provider='google') then raise exception 'google required'; end if;
 if policy is distinct from 'v1' or not exists(select from auth.users where id=auth.uid() and email_confirmed_at is not null) then raise exception 'confirmation required'; end if;
 insert into studio_private.members(id,policy) values(auth.uid(),$1) on conflict(id) do update set policy=excluded.policy;
 if not public.studio_active() then raise exception 'inactive';end if;
end $$;
create function public.study_save(batch jsonb) returns void language plpgsql security definer set search_path='' as $$
declare item jsonb;
begin
 if not public.studio_active() or jsonb_array_length(batch)>60 or octet_length(batch::text)>10000000 then raise exception 'inactive';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,3741));
 for item in select value from jsonb_array_elements(batch) loop
 if (item->>'rev')::int=0 then
 insert into public.study_records(owner,kind,payload) values(auth.uid(),item->>'kind',item->'payload') on conflict do nothing;
 else
 update public.study_records set payload=item->'payload',rev=rev+1 where owner=auth.uid() and kind=item->>'kind' and rev=(item->>'rev')::int;
 end if;
 if not found then raise exception 'revision conflict' using errcode='40001';end if;
 end loop;
 if (select count(*) from public.study_records where owner=auth.uid())>60 then raise exception 'size'; end if;
end $$;
create function public.studio_report(body text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.studio_active() or (select count(*) from studio_private.reports where owner=auth.uid() and created_at>now()-interval '1 day')>=10 then raise exception 'unavailable'; end if;
 insert into studio_private.reports(owner,body) values(auth.uid(),$1);
end $$;
create function public.studio_admin(operation text default 'view',target uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.studio_active() or auth.jwt()->>'aal' is distinct from 'aal2' or not exists(select from studio_private.members where id=auth.uid() and manager) then raise exception 'forbidden'; end if;
 if operation='toggle' then update studio_private.flags set enabled=not enabled;
 elsif operation='close' then update studio_private.reports set closed=true where id=target;
 elsif operation in ('suspend','restore') then update studio_private.members set suspended=operation='suspend' where id=target and not manager;
 elsif operation<>'view' then raise exception 'unknown';end if;
 insert into studio_private.audit values(auth.uid(),operation,target,now());
 return jsonb_build_object('enabled',(select enabled from studio_private.flags),'members',(select count(*) from studio_private.members),
 'used',(select coalesce(sum(usd_micros),0) from public.toefl_ai_cost),'reports',coalesce((select jsonb_agg(r) from (select * from studio_private.reports where not closed order by created_at limit 100) r),'[]'::jsonb));
end $$;
revoke execute on function public.studio_active(),public.join_studio(text),public.study_save(jsonb),public.studio_report(text),public.studio_admin(text,uuid) from public,anon;
grant execute on function public.studio_active(),public.join_studio(text),public.study_save(jsonb),public.studio_report(text),public.studio_admin(text,uuid) to authenticated;
create function public.member_reserve(who uuid,sid uuid,task text,engine text,amount integer,digest_key text) returns jsonb language plpgsql security definer set search_path='' as $$
declare start_day timestamptz:=date_trunc('day',now(),'Asia/Seoul'); b text; f studio_private.flags%rowtype; spent bigint; today bigint; auto_used bigint; remaining jsonb; rid uuid;
begin
 perform pg_advisory_xact_lock(81502062);
 if not exists(select from studio_private.members m join auth.sessions s on s.user_id=m.id where m.id=who and s.id=sid and not suspended and policy='v1') then raise exception 'forbidden';end if;
 select * into f from studio_private.flags;
 select coalesce(sum(usd_micros),0),coalesce(sum(usd_micros) filter(where created_at>=start_day),0) into spent,today from public.toefl_ai_cost;
 select jsonb_build_object('writing',greatest(0,2-count(*) filter(where bucket='writing' and created_at>=start_day)),
 'voice',greatest(0,4-count(*) filter(where bucket='voice' and created_at>=start_day)),
 'review',greatest(0,3-count(*) filter(where bucket='review' and created_at>=start_day)),
 'diagnose',greatest(0,1-count(*) filter(where bucket='diagnose'))) into remaining from public.toefl_ai_cost where member=who and created_at>=start_day-interval '6 days';
 select coalesce(sum(usd_micros),0) into auto_used from public.toefl_ai_cost where created_at>=start_day and (bucket='auto' or action in ('readingTask','speakingSet','generate','listeningTask','writingTask','buildTask','expressive','auditTask','transferTask'));
 remaining:=remaining||jsonb_build_object('auto',greatest(0,36-(select count(*) from public.toefl_ai_cost where member=who and bucket='auto' and created_at>=start_day)));
 b:=case when task in ('readingTask','speakingSet','listeningTask','writingTask','buildTask','expressive','auditTask','transferTask','insight') then 'auto' when task in ('writing','sentence','logic') then 'writing' when task='voice' then 'voice' when task='diagnose' then 'diagnose' when task in ('remedy','check','listenCoach','recallCoach','speech') then 'review' end;
 if amount>0 and (task <> 'insight' or not exists(select from public.toefl_ai_cost where member=who and action='insight' and (created_at>now()-interval '1 hour' or (fingerprint=digest_key and created_at>=start_day)))) and b is not null and f.enabled and spent+amount<=f.cap and (b<>'auto' or auto_used+amount<=750000) and (remaining->>b)::int>0 and
 (b='auto' or not exists(select from public.toefl_ai_cost where member=who and (created_at>now()-interval '3 seconds' or (fingerprint=digest_key and created_at>=start_day)))) then
 if public.toefl_tick() then
 insert into public.toefl_ai_cost(member,action,model,usd_micros,bucket,fingerprint) values(who,task,engine,amount,b,digest_key) returning id into rid;
 end if;
 end if;
 return jsonb_build_object('id',rid,'remaining',remaining,'enabled',f.enabled and spent<f.cap,'autoLimited',auto_used+amount>750000);
end $$;
revoke all on function public.member_reserve(uuid,uuid,text,text,int,text) from public,anon,authenticated;
grant execute on function public.member_reserve(uuid,uuid,text,text,int,text) to service_role;
grant delete on public.study_records,public.toefl_minutes,public.toefl_clips to service_role;
create function public.studio_clear(who uuid) returns void language plpgsql security invoker set search_path='' as $$
begin
 delete from studio_private.original where owner=who;
 delete from public.toefl_notebook where owner=who;
 delete from public.study_records where owner=who;
 delete from public.toefl_minutes where owner=who;
 delete from public.toefl_clips where owner=who;
end $$;
revoke all on function public.studio_clear(uuid) from public,anon,authenticated;
grant execute on function public.studio_clear(uuid) to service_role;
grant select on public.study_records,public.toefl_minutes to service_role;

grant select on public.study_records to service_role;
create table public.oti_pool(id uuid primary key default gen_random_uuid(),kind text not null,item jsonb not null,active boolean default true,created_at timestamptz default now(),unique(kind,item_hash),item_hash text generated always as (md5((item - 'id'::text)::text)) stored);
create table public.oti_jobs(kind text primary key,lease uuid,expires timestamptz,stage jsonb);
create table public.oti_audio(hash text primary key,audio text not null);
alter table public.oti_pool enable row level security;
alter table public.oti_jobs enable row level security;
alter table public.oti_audio enable row level security;
revoke all on public.oti_pool,public.oti_jobs,public.oti_audio from public,anon,authenticated;
grant select,insert,update on public.oti_pool,public.oti_jobs,public.oti_audio to service_role;
create function public.oti_claim(topic text, token uuid) returns boolean language sql security invoker set search_path='' as $$
with job as (insert into public.oti_jobs(kind,lease,expires) values(topic,token,now()+interval '130 seconds') on conflict(kind) do update set lease=token,expires=excluded.expires where public.oti_jobs.expires<now() returning 1) select exists(select from job)
$$;
revoke all on function public.oti_claim(text,uuid) from public,anon,authenticated;
grant execute on function public.oti_claim(text,uuid) to service_role;
create table studio_private.quiz(id int primary key,area text,prompt text,options jsonb,solution int,why text);
insert into studio_private.quiz values
(1,'Reading','Tours run every day except Mondays. On public holidays the gallery remains closed, even on weekends. Which visit is possible?','["Monday","A holiday Saturday","An ordinary Tuesday"]',2,'요일과 공휴일 예외를 모두 확인하세요.'),
(2,'Listening','What does the speaker request?','["Returning books","Ordering tickets","Finding a class"]',0,'Would you mind 뒤에 오는 동작을 확인하세요.'),
(3,'Writing','You need a revised document today. Which request specifies the action and deadline?','["Could you check this?","Could you send the revision by noon today?","I need it soon."]',1,'구체적인 행동과 기한을 함께 제시하세요.'),
(4,'Speaking','Which phrase signals a contrasting point in a spoken response?','["For instance","In addition","On the other hand"]',2,'대조할 때 쓰는 표현을 한 덩어리로 익히세요.');
create function public.diagnostic_start() returns jsonb language sql security definer set search_path='' as $$
select jsonb_agg(jsonb_build_array(area,prompt,options) order by id) from studio_private.quiz where public.studio_active()
$$;
create function public.diagnostic_finish(answers jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if not public.studio_active() or jsonb_array_length(answers)<>4 then raise exception 'invalid';end if;
 select jsonb_agg(jsonb_build_object('right',to_jsonb(solution)=answers->(id-1),'why',why) order by id) into result from studio_private.quiz;
 return result;
end $$;
revoke all on function public.diagnostic_start(),public.diagnostic_finish(jsonb) from public,anon;
grant execute on function public.diagnostic_start(),public.diagnostic_finish(jsonb) to authenticated;
create or replace function public.oti_manager() returns boolean language sql stable security definer set search_path='' as $$
select public.studio_active() and exists(select 1 from studio_private.members where id=auth.uid() and manager)
$$;
revoke all on function public.oti_manager() from public,anon;
grant execute on function public.oti_manager() to authenticated;
commit;
