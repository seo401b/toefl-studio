create or replace function public.oti_withdraw(who uuid, sid uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(who::text,3741));
  if not exists(select 1 from auth.sessions where id=sid and user_id=who)
     or not exists(select 1 from studio_private.members where id=who and not suspended)
  then raise exception 'inactive'; end if;
  perform public.studio_clear(who);
  delete from studio_private.reports where owner=who;
  delete from studio_private.members where id=who;
end;
$$;
revoke all on function public.oti_withdraw(uuid,uuid) from public, anon, authenticated;
grant execute on function public.oti_withdraw(uuid,uuid) to service_role;
