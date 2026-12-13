create function public.endnote_local_admin(token text, action text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; v public.endnote;
begin
 if encode(sha256(convert_to(token,'UTF8')),'hex') is distinct from 'REPLACE_WITH_SERVER_TOKEN_SHA256' then
 raise insufficient_privilege;
 end if;
 if action='list' then
 select coalesce(jsonb_agg(t),'[]'::jsonb) into result from
 (select * from public.endnote order by registration_number limit 500 offset greatest(0,(payload->>'offset')::int)) t;
 elsif action='edit' then
 v:=jsonb_populate_record(null::public.endnote,payload->'entry');
 update public.endnote set "participantName"=v."participantName","classSection"=v."classSection",activity=v.activity,contact=v.contact,participation=v.participation,"teamName"=nullif(v."teamName",''),"teamMembers"=nullif(v."teamMembers",''),"actDescription"=nullif(v."actDescription",''),notes=v.notes
 where id=(payload->>'id')::uuid returning to_jsonb(id) into result;
 elsif action='delete' then
 delete from public.endnote where id=(payload->>'id')::uuid returning to_jsonb(id) into result;
 end if;
 if result is null then raise exception 'invalid record'; end if;
 return result;
end $$;
revoke all on function public.endnote_local_admin(text,text,jsonb) from public,authenticated;
grant execute on function public.endnote_local_admin(text,text,jsonb) to anon;

