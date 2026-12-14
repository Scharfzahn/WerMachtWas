-- Update 20 (nach update-19-fuer-andere-eintragen.sql ausführen):
-- Admins können auch in Mitmach-Listen („👥 Mitmachen“) andere Personen eintragen.
--  * Person kommt aus den bekannten Namen oder ist neu (wird dann als vorgemerkter Name angelegt).
--  * Übernimmt jemand später den vorgemerkten Namen, gehen auch seine Anmeldungen in Unterlisten auf ihn über.

-- Vorgemerkter Name wird übernommen: Einträge UND Anmeldungen wechseln zum neuen Besitzer
create or replace function public._claim_placeholder(p_server uuid, p_uid text, p_name text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare ph text;
begin
  select uid into ph from public.profiles
   where server_id = p_server and uid like 'ph:%' and lower(name) = lower(p_name) and uid <> p_uid;
  if ph is null then return; end if;
  update public.items i set owner = p_uid, who = left(p_name, 60) from public.lists l
   where l.id = i.list_id and l.server_id = p_server and i.owner = ph;
  -- Steht die Person in einer Unterliste schon selbst drin, fällt die vorgemerkte Anmeldung weg
  delete from public.signups g using public.items i, public.lists l
   where g.uid = ph and i.id = g.item_id and l.id = i.list_id and l.server_id = p_server
     and exists (select 1 from public.signups x where x.item_id = g.item_id and x.uid = p_uid);
  update public.signups g set uid = p_uid, name = left(p_name, 60) from public.items i, public.lists l
   where g.uid = ph and i.id = g.item_id and l.id = i.list_id and l.server_id = p_server;
  delete from public.profiles where server_id = p_server and uid = ph;
end $$;
revoke all on function public._claim_placeholder(uuid, text, text) from public, anon, authenticated;

-- Admin trägt eine andere Person in eine Unterliste ein
create or replace function public.join_item_for(p_token text, p_item_id uuid, p_who text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); pr public.profiles; cap int; cnt int;
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  select i.capacity into cap from public.items i join public.lists l on l.id = i.list_id
   where i.id = p_item_id and i.deleted_at is null and l.deleted_at is null and l.kind = 'groups'
     and l.server_id = s.server_id
   for update of i;
  if not found then raise exception 'Unterliste nicht gefunden'; end if;
  pr := public._person_for(s.server_id, p_who);
  if exists (select 1 from public.signups where item_id = p_item_id and uid = pr.uid) then
    raise exception '% ist hier schon eingetragen', pr.name;
  end if;
  select count(*) into cnt from public.signups where item_id = p_item_id;
  if cap is not null and cnt >= cap then raise exception 'Diese Unterliste ist schon voll'; end if;
  insert into public.signups(item_id, uid, name) values (p_item_id, pr.uid, pr.name);
end $$;

revoke all on function public.join_item_for(text, uuid, text) from public, authenticated;
grant execute on function public.join_item_for(text, uuid, text) to anon;

notify pgrst, 'reload schema';
