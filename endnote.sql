-- Existing table and numbering stay in place.
revoke insert ("participantName","classSection",activity,"actDescription",participation,"teamName","teamMembers",contact,notes) on public.endnote from anon,authenticated;
revoke insert on public.endnote from anon,authenticated;
grant select,delete,update ("participantName","classSection",activity,"actDescription",participation,"teamName","teamMembers",contact,notes) on public.endnote to authenticated;
create policy endnote_managers on public.endnote for all to authenticated
using (((select auth.jwt())->'app_metadata'->'endnote_admin') = 'true'::jsonb)
with check (((select auth.jwt())->'app_metadata'->'endnote_admin') = 'true'::jsonb);

alter table public.endnote add constraint endnote_valid_performance check ((
 length(btrim("participantName")) between 1 and 80 and
 "classSection" ~ '^1[12] [A-Z0-9-]{1,10}$' and
 contact ~ '^[6-9][0-9]{9}$' and activity in ('Dance','Singing','Other act') and
 length(coalesce("actDescription",''))<=120 and (activity <> 'Other act' or length(btrim("actDescription"))>0) and
 length(coalesce(notes,''))<=400 and
 ((participation='Solo' and "teamName" is null and "teamMembers" is null)
 or (participation='Group' and length(btrim("teamName")) between 1 and 80 and length(btrim("teamMembers")) between 1 and 600))
) is true);

create unique index endnote_equivalent on public.endnote
(contact,lower(btrim("participantName")),"classSection",activity,participation,lower(coalesce("actDescription",'')),lower(coalesce("teamName",'')),md5(lower(coalesce("teamMembers",''))));

create function public.submit_endnote(entry jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare receipt text; phone text:=btrim(entry->>'contact');
begin
 if octet_length(entry::text)>16000 or phone is null or phone !~ '^[6-9][0-9]{9}$' then raise exception 'invalid' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('endnote:'||phone,0));
 if (select count(*) from public.endnote where contact=phone and created_at>now()-interval '5 minutes')>=5 then raise exception 'slow down' using errcode='P0001'; end if;
 insert into public.endnote ("participantName","classSection",activity,"actDescription",participation,"teamName","teamMembers",contact,notes)
 values (btrim(entry->>'participantName'),btrim(entry->>'classSection'),entry->>'activity',nullif(btrim(entry->>'actDescription'),''),entry->>'participation',nullif(btrim(entry->>'teamName'),''),nullif(btrim(entry->>'teamMembers'),''),phone,nullif(btrim(entry->>'notes'),''))
 returning registration_id into receipt;
 return receipt;
exception when unique_violation then raise exception 'duplicate' using errcode='23505';
when check_violation or not_null_violation then raise exception 'invalid' using errcode='22023';
end $$;
revoke all on function public.submit_endnote(jsonb) from public;
grant execute on function public.submit_endnote(jsonb) to anon,authenticated;
