-- Update 21 (nach update-20-mitmachen-fuer-andere.sql ausführen):
-- Neue Listenart „🕗 Schichten“: Admins legen Schichten mit Uhrzeit (von–bis) und Personenzahl an,
-- alle tragen sich per Knopf ein. Wie „Mitmachen“, nur mit Zeitfenster:
--  * Pro Schicht: Name, Beginn, Ende (gleicher Tag), benötigte Personen (optional)
--  * Wer schon in einer anderen Schicht derselben Liste steht, die sich zeitlich überschneidet, kann sich
--    nicht zusätzlich eintragen (gilt auch, wenn Admins jemanden eintragen).
--  * Admins können Schichten ändern und Leute eintragen/austragen (wie bei „Mitmachen“).

-- ---------- Tabellen ----------
alter table public.items add column if not exists time_from text;
alter table public.items add column if not exists time_to text;
alter table public.items drop constraint if exists items_time_check;
alter table public.items add constraint items_time_check check (
  (time_from is null and time_to is null)
  or (time_from ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and time_to ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and time_from < time_to));

alter table public.lists drop constraint if exists lists_kind_check;
alter table public.lists add constraint lists_kind_check check (kind in ('normal', 'info', 'groups', 'shifts'));

-- ---------- Hilfsfunktionen ----------
-- Name der Schicht, die sich zeitlich mit p_item überschneidet und in der p_uid schon steht (sonst null)
create or replace function public._shift_conflict(p_item uuid, p_uid text)
returns text language sql stable security definer set search_path = public as $$
  select o.what
    from public.items me
    join public.lists l on l.id = me.list_id and l.kind = 'shifts'
    join public.items o on o.list_id = me.list_id and o.id <> me.id and o.deleted_at is null
    join public.signups g on g.item_id = o.id and g.uid = p_uid
   where me.id = p_item
     and me.time_from is not null and o.time_from is not null
     and me.time_from < o.time_to and o.time_from < me.time_to
   limit 1;
$$;
revoke all on function public._shift_conflict(uuid, text) from public, anon, authenticated;

create or replace function public._shift_check(p_what text, p_from text, p_to text, p_capacity int)
returns void language plpgsql as $$
begin
  if coalesce(trim(p_what), '') = '' then raise exception 'Name der Schicht fehlt'; end if;
  if coalesce(p_from, '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or coalesce(p_to, '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception 'Bitte Beginn und Ende als Uhrzeit angeben';
  end if;
  if p_from >= p_to then raise exception 'Das Ende muss nach dem Beginn liegen (Schichten gehen bis max. 23:59)'; end if;
  if p_capacity is not null and (p_capacity < 1 or p_capacity > 200) then raise exception 'Anzahl zwischen 1 und 200'; end if;
end $$;
revoke all on function public._shift_check(text, text, text, int) from public, anon, authenticated;

-- ---------- Listen ----------
create or replace function public.set_list_kind(p_token text, p_id uuid, p_kind text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  if coalesce(p_kind, '') not in ('normal', 'info', 'groups', 'shifts') then raise exception 'Unbekannte Listenart'; end if;
  update public.lists set kind = p_kind where id = p_id and server_id = s.server_id and deleted_at is null;
  if not found then raise exception 'Liste nicht gefunden'; end if;
end $$;

create or replace function public.get_lists(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); adm boolean := s.role = 'admin';
begin
  return coalesce((
    select json_agg(json_build_object(
      'id', l.id, 'title', l.title, 'date', l.date, 'note', l.note, 'emoji', l.emoji, 'kind', l.kind,
      'show_from', l.show_from,
      'scheduled', coalesce(l.show_from > now(), false),
      'expired', coalesce(public._list_day(l.date) < public._today(), false),
      'hidden', coalesce(public._list_day(l.date) + 5 < public._today(), false),
      'items', coalesce((select json_agg(json_build_object(
          'id', i.id, 'what', i.what, 'who', i.who, 'done', i.done, 'category', i.category,
          'created_at', i.created_at, 'capacity', i.capacity,
          'time_from', i.time_from, 'time_to', i.time_to,
          'mine', i.owner = s.uid,
          'verified', i.owner like 'sp:%' and l.kind <> 'info',
          'device', case when adm then public._device_tag(s.server_id, i.owner) end,
          'blocked', case when adm then public._is_blocked(s.server_id, i.owner) end,
          'signups', case when l.kind in ('groups', 'shifts') then coalesce((select json_agg(json_build_object(
              'id', g.id, 'name', g.name, 'mine', g.uid = s.uid, 'verified', g.uid like 'sp:%') order by g.created_at)
            from public.signups g where g.item_id = i.id), '[]'::json) end
        ) order by i.created_at)
        from public.items i where i.list_id = l.id and i.deleted_at is null), '[]'::json)
    ) order by l.created_at desc)
    from public.lists l
    where l.server_id = s.server_id and l.deleted_at is null
      and (adm or public._member_can_see(l.date, l.show_from))
  ), '[]'::json);
end $$;

-- Normale Einträge: bei Schichten-Listen geht das nur über add_shift (und nur für Admins)
create or replace function public.add_item(p_token text, p_list_id uuid, p_what text, p_who text default '')
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); i public.items; k text; nm text; own text; pr public.profiles;
begin
  if s.role <> 'admin' and public._is_blocked(s.server_id, s.uid) then
    raise exception 'Dieses Gerät wurde von einem Admin gesperrt';
  end if;
  if coalesce(trim(p_what), '') = '' then raise exception 'Eintrag fehlt'; end if;
  select kind into k from public.lists
   where id = p_list_id and server_id = s.server_id and deleted_at is null
     and (s.role = 'admin' or public._member_can_see(date, show_from));
  if k is null then raise exception 'Liste nicht gefunden'; end if;
  if k in ('info', 'groups', 'shifts') and s.role <> 'admin' then raise exception 'In diese Liste können nur Admins etwas eintragen'; end if;
  if k = 'shifts' then raise exception 'Schichten werden mit Uhrzeit angelegt'; end if;
  own := s.uid;
  nm := public._my_name(s.server_id, s.uid);
  if nm is null and s.role <> 'admin' then raise exception 'Bitte gib zuerst deinen Namen an'; end if;
  if s.role = 'admin' and coalesce(trim(p_who), '') <> '' then
    if k = 'info' then nm := trim(p_who);
    elsif k = 'normal' then
      pr := public._person_for(s.server_id, p_who);
      own := pr.uid; nm := pr.name;
    end if;
  end if;
  if k = 'groups' then nm := ''; end if;
  if (select count(*) from public.items where list_id = p_list_id and deleted_at is null) >= 300 then raise exception 'Liste ist voll'; end if;
  insert into public.items(list_id, what, who, owner)
    values (p_list_id, left(trim(p_what), case when k = 'info' then 500 else 150 end),
            left(coalesce(nm, ''), 60), own)
    returning * into i;
  return json_build_object('id', i.id, 'what', i.what, 'who', i.who, 'done', i.done, 'category', i.category,
    'created_at', i.created_at, 'capacity', i.capacity, 'mine', own = s.uid,
    'verified', own like 'sp:%' and k <> 'info',
    'device', case when s.role = 'admin' then public._device_tag(s.server_id, own) end,
    'blocked', case when s.role = 'admin' then public._is_blocked(s.server_id, own) else false end,
    'signups', case when k = 'groups' then '[]'::json end);
end $$;

-- ---------- Schichten ----------
create or replace function public.add_shift(p_token text, p_list_id uuid, p_what text, p_from text, p_to text, p_capacity int default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); i public.items;
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  perform public._shift_check(p_what, p_from, p_to, p_capacity);
  if not exists (select 1 from public.lists where id = p_list_id and server_id = s.server_id and deleted_at is null and kind = 'shifts') then
    raise exception 'Schichten-Liste nicht gefunden';
  end if;
  if (select count(*) from public.items where list_id = p_list_id and deleted_at is null) >= 300 then raise exception 'Liste ist voll'; end if;
  insert into public.items(list_id, what, who, owner, capacity, time_from, time_to)
    values (p_list_id, left(trim(p_what), 80), '', s.uid, p_capacity, p_from, p_to)
    returning * into i;
  return json_build_object('id', i.id, 'what', i.what, 'who', i.who, 'done', i.done, 'category', i.category,
    'created_at', i.created_at, 'capacity', i.capacity, 'time_from', i.time_from, 'time_to', i.time_to,
    'mine', true, 'verified', false, 'device', public._device_tag(s.server_id, s.uid), 'blocked', false,
    'signups', '[]'::json);
end $$;

create or replace function public.update_shift(p_token text, p_id uuid, p_what text, p_from text, p_to text, p_capacity int default null)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); lid uuid; clash text;
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  perform public._shift_check(p_what, p_from, p_to, p_capacity);
  select i.list_id into lid from public.items i join public.lists l on l.id = i.list_id
   where i.id = p_id and i.deleted_at is null and l.deleted_at is null and l.kind = 'shifts' and l.server_id = s.server_id;
  if lid is null then raise exception 'Schicht nicht gefunden'; end if;
  -- Neue Zeit darf niemanden in zwei überlappende Schichten bringen
  select g.name || ' ist in „' || o.what || '“ eingetragen' into clash
    from public.signups g
    join public.items o on o.list_id = lid and o.id <> p_id and o.deleted_at is null
     and o.time_from is not null and p_from < o.time_to and o.time_from < p_to
    join public.signups mine on mine.item_id = p_id and mine.uid = g.uid
   where g.item_id = o.id
   limit 1;
  if clash is not null then raise exception 'Überschneidung: % (zur neuen Zeit)', clash; end if;
  update public.items set what = left(trim(p_what), 80), time_from = p_from, time_to = p_to, capacity = p_capacity
   where id = p_id;
end $$;

-- ---------- Eintragen (Mitmachen + Schichten) ----------
create or replace function public.join_item(p_token text, p_item_id uuid)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); nm text; cap int; cnt int; clash text;
begin
  if s.role <> 'admin' and public._is_blocked(s.server_id, s.uid) then
    raise exception 'Dieses Gerät wurde von einem Admin gesperrt';
  end if;
  nm := public._my_name(s.server_id, s.uid);
  if nm is null then raise exception 'Bitte gib zuerst deinen Namen an'; end if;
  select i.capacity into cap from public.items i join public.lists l on l.id = i.list_id
   where i.id = p_item_id and i.deleted_at is null and l.deleted_at is null and l.kind in ('groups', 'shifts')
     and l.server_id = s.server_id and (s.role = 'admin' or public._member_can_see(l.date, l.show_from))
   for update of i;
  if not found then raise exception 'Eintrag nicht gefunden'; end if;
  if exists (select 1 from public.signups where item_id = p_item_id and uid = s.uid) then return; end if;
  clash := public._shift_conflict(p_item_id, s.uid);
  if clash is not null then raise exception 'Zu dieser Zeit bist du schon in „%“ eingetragen', clash; end if;
  select count(*) into cnt from public.signups where item_id = p_item_id;
  if cap is not null and cnt >= cap then raise exception 'Das ist schon voll'; end if;
  insert into public.signups(item_id, uid, name) values (p_item_id, s.uid, nm);
end $$;

create or replace function public.join_item_for(p_token text, p_item_id uuid, p_who text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); pr public.profiles; cap int; cnt int; clash text;
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  select i.capacity into cap from public.items i join public.lists l on l.id = i.list_id
   where i.id = p_item_id and i.deleted_at is null and l.deleted_at is null and l.kind in ('groups', 'shifts')
     and l.server_id = s.server_id
   for update of i;
  if not found then raise exception 'Eintrag nicht gefunden'; end if;
  pr := public._person_for(s.server_id, p_who);
  if exists (select 1 from public.signups where item_id = p_item_id and uid = pr.uid) then
    raise exception '% ist hier schon eingetragen', pr.name;
  end if;
  clash := public._shift_conflict(p_item_id, pr.uid);
  if clash is not null then raise exception '% ist zu dieser Zeit schon in „%“ eingetragen', pr.name, clash; end if;
  select count(*) into cnt from public.signups where item_id = p_item_id;
  if cap is not null and cnt >= cap then raise exception 'Das ist schon voll'; end if;
  insert into public.signups(item_id, uid, name) values (p_item_id, pr.uid, pr.name);
end $$;

-- ---------- Rechte ----------
revoke all on function public.add_shift(text, uuid, text, text, text, int), public.update_shift(text, uuid, text, text, text, int) from public, authenticated;
grant execute on function public.add_shift(text, uuid, text, text, text, int), public.update_shift(text, uuid, text, text, text, int) to anon;

notify pgrst, 'reload schema';
