create table public.toefl_ai_cost (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 action text not null, model text not null, usd_micros integer not null check(usd_micros>=0), settled boolean not null default false
);
alter table public.toefl_ai_cost enable row level security;
revoke all on public.toefl_ai_cost from public,anon,authenticated;
grant select,insert,update on public.toefl_ai_cost to service_role;
create function public.toefl_reserve(task text, engine text, amount integer)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare used bigint; rid uuid; cap constant integer:=8500000;
begin
 perform pg_advisory_xact_lock(81502062);
 select coalesce(sum(usd_micros),0) into used from public.toefl_ai_cost;
 if amount>0 and used+amount<=cap then
  if not public.toefl_tick() then return jsonb_build_object('limited',true); end if;
  insert into public.toefl_ai_cost(action,model,usd_micros) values(task,engine,amount) returning id into rid;
 end if;
 return jsonb_build_object('id',rid,'used',used,'cap',cap);
end $$;
revoke all on function public.toefl_reserve(text,text,integer) from public,anon,authenticated;
grant execute on function public.toefl_reserve(text,text,integer) to service_role;