create or replace function public.member_reserve(who uuid,sid uuid,task text,engine text,amount integer,digest_key text) returns jsonb language plpgsql security definer set search_path='' as $$
declare start_day timestamptz:=date_trunc('day',now(),'Asia/Seoul'); b text; f studio_private.flags%rowtype; spent bigint; today bigint; auto_used bigint; remaining jsonb; rid uuid;
begin
 perform pg_advisory_xact_lock(81502062);
 if not exists(select from studio_private.members m join auth.sessions s on s.user_id=m.id where m.id=who and s.id=sid and not suspended and policy='v1') then raise exception 'forbidden';end if;
 select * into f from studio_private.flags;
 b:=case when task in ('readingTask','speakingSet','listeningTask','writingTask','buildTask','expressive','auditTask','transferTask','insight') then 'auto' when task in ('writing','sentence','logic') then 'writing' when task='voice' then 'voice' when task='diagnose' then 'diagnose' when task in ('remedy','check','listenCoach','recallCoach','speech') then 'review' end;
 -- Manager calls still require a valid session, a supported task and the AI switch.
 -- Keep the cost ledger and suppress accidental double submissions.
 if exists(select 1 from studio_private.members m where m.id=who and m.manager) then
   if amount>0 and b is not null and f.enabled and not exists(
     select 1 from public.toefl_ai_cost
     where member=who and action=task and fingerprint=digest_key
       and created_at>now()-interval '3 seconds'
   ) then
     insert into public.toefl_ai_cost(member,action,model,usd_micros,bucket,fingerprint)
       values(who,task,engine,amount,b,digest_key) returning id into rid;
   end if;
   return jsonb_build_object('id',rid,'remaining',null,'unlimited',true,
     'enabled',f.enabled,'autoLimited',false);
 end if;
 select coalesce(sum(usd_micros),0),coalesce(sum(usd_micros) filter(where created_at>=start_day),0) into spent,today from public.toefl_ai_cost;
 select jsonb_build_object('writing',greatest(0,2-count(*) filter(where bucket='writing' and created_at>=start_day)),
 'voice',greatest(0,4-count(*) filter(where bucket='voice' and created_at>=start_day)),
 'review',greatest(0,3-count(*) filter(where bucket='review' and created_at>=start_day)),
 'diagnose',greatest(0,1-count(*) filter(where bucket='diagnose'))) into remaining from public.toefl_ai_cost where member=who and created_at>=start_day-interval '6 days';
 select coalesce(sum(usd_micros),0) into auto_used from public.toefl_ai_cost where created_at>=start_day and (bucket='auto' or action in ('readingTask','speakingSet','generate','listeningTask','writingTask','buildTask','expressive','auditTask','transferTask'));
 remaining:=remaining||jsonb_build_object('auto',greatest(0,36-(select count(*) from public.toefl_ai_cost where member=who and bucket='auto' and created_at>=start_day)));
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
