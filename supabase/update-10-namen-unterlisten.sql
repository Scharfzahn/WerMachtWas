-- Update 10 (nach update-9-sichtbar-ab.sql ausführen):
--  * Feste Namen: jede Person gibt einmal ihren Namen an, er wird für alle Einträge benutzt (pro Server eindeutig)
--  * Unterlisten: neue Listenart 'groups' ("Mitmachen") – Admins legen Unterlisten an, alle tragen sich per Knopf ein
--  * Server-Admins dürfen Name und Emoji ihres eigenen Servers ändern

-- ---------- Tabellen ----------
create table if not exists public.profiles (
  server_id uuid not null references public.servers(id) on delete cascade,
  uid text not null,
  name text not null,
  created_at timestamptz not null default now(),
  primary key (server_id, uid)
);
create unique index if not exists profiles_name_unique on public.profiles (server_id, lower(name));
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;

alter table public.items add column if not exists capacity int;

create table if not exists public.signups (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  uid text not null,
  name text not null,
  created_at timestamptz not null default now(),
  unique (item_id, uid)
);
create index if not exists signups_item_idx on public.signups(item_id);
alter table public.signups enable row level security;
revoke all on public.signups from anon, authenticated;

alter table public.lists drop constraint if exists lists_kind_check;
alter table public.lists add constraint lists_kind_check check (kind in ('normal', 'info', 'groups'));

-- ---------- Hilfsfunktionen ----------
create or replace function public._my_name(p_server uuid, p_uid text)
returns text language sql stable security definer set search_path = public as $$
  select name from public.profiles where server_id = p_server and uid = p_uid;
$$;
revoke all on function public._my_name(uuid, text) from public, anon, authenticated;

-- ---------- Name ----------
create or replace function public.me(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  return json_build_object('role', s.role, 'uid', s.uid,
    'server', (select name from public.servers where id = s.server_id),
    'emoji', (select emoji from public.servers where id = s.server_id),
    'name', public._my_name(s.server_id, s.uid),
    'blocked', s.role <> 'admin' and public._is_blocked(s.server_id, s.uid));
end $$;

-- Namen einmalig festlegen. Mitglieder können ihn danach nicht mehr selbst ändern (Admins schon).
create or replace function public.set_my_name(p_token text, p_name text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); n text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if length(n) < 2 then raise exception 'Bitte gib deinen Namen ein (mind. 2 Zeichen)'; end if;
  if length(n) > 40 then raise exception 'Der Name ist zu lang (max. 40 Zeichen)'; end if;
  if s.role <> 'admin' and public._my_name(s.server_id, s.uid) is not null then
    raise exception 'Dein Name ist schon gespeichert. Ein Admin kann ihn zurücksetzen.';
  end if;
  if exists (select 1 from public.profiles where server_id = s.server_id and lower(name) = lower(n) and uid <> s.uid) then
    raise exception 'Den Namen „%“ gibt es hier schon. Nimm z. B. noch den Anfangsbuchstaben vom Nachnamen dazu.', n;
  end if;
  insert into public.profiles(server_id, uid, name) values (s.server_id, s.uid, n)
    on conflict (server_id, uid) do update set name = excluded.name;
  return json_build_object('name', n);
end $$;

create or replace function public.get_profiles(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  return coalesce((select json_agg(json_build_object(
      'device', public._device_tag(p.server_id, p.uid), 'name', p.name, 'created_at', p.created_at,
      'me', p.uid = s.uid) order by lower(p.name))
    from public.profiles p where p.server_id = s.server_id), '[]'::json);
end $$;

-- Namen eines Geräts zurücksetzen (es wird dann neu gefragt)
create or replace function public.reset_profile(p_token text, p_device text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  delete from public.profiles where server_id = s.server_id and public._device_tag(server_id, uid) = p_device;
end $$;

-- ---------- Server-Admins: eigenen Server umbenennen ----------
create or replace function public.update_my_server(p_token text, p_name text, p_emoji text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); n text := trim(coalesce(p_name, ''));
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  if n = '' then raise exception 'Name fehlt'; end if;
  update public.servers set name = left(n, 60),
    emoji = coalesce(nullif(left(trim(coalesce(p_emoji, '')), 16), ''), emoji)
  where id = s.server_id;
  return (select json_build_object('name', name, 'emoji', emoji) from public.servers where id = s.server_id);
end $$;

-- ---------- Listen ----------
create or replace function public.set_list_kind(p_token text, p_id uuid, p_kind text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  if coalesce(p_kind, '') not in ('normal', 'info', 'groups') then raise exception 'Unbekannte Listenart'; end if;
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
          'mine', i.owner = s.uid,
          'device', case when adm then public._device_tag(s.server_id, i.owner) end,
          'blocked', case when adm then public._is_blocked(s.server_id, i.owner) end,
          'signups', case when l.kind = 'groups' then coalesce((select json_agg(json_build_object(
              'id', g.id, 'name', g.name, 'mine', g.uid = s.uid) order by g.created_at)
            from public.signups g where g.item_id = i.id), '[]'::json) end
        ) order by i.created_at)
        from public.items i where i.list_id = l.id and i.deleted_at is null), '[]'::json)
    ) order by l.created_at desc)
    from public.lists l
    where l.server_id = s.server_id and l.deleted_at is null
      and (adm or public._member_can_see(l.date, l.show_from))
  ), '[]'::json);
end $$;

-- Eintrag hinzufügen. Der Name kommt jetzt aus dem gespeicherten Profil.
-- Nur Admins dürfen bei Info-Listen einen anderen Absender angeben (z. B. „Frau Seidler“).
create or replace function public.add_item(p_token text, p_list_id uuid, p_what text, p_who text default '')
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); i public.items; k text; nm text;
begin
  if s.role <> 'admin' and public._is_blocked(s.server_id, s.uid) then
    raise exception 'Dieses Gerät wurde von einem Admin gesperrt';
  end if;
  if coalesce(trim(p_what), '') = '' then raise exception 'Eintrag fehlt'; end if;
  select kind into k from public.lists
   where id = p_list_id and server_id = s.server_id and deleted_at is null
     and (s.role = 'admin' or public._member_can_see(date, show_from));
  if k is null then raise exception 'Liste nicht gefunden'; end if;
  if k in ('info', 'groups') and s.role <> 'admin' then raise exception 'In diese Liste können nur Admins etwas eintragen'; end if;
  nm := public._my_name(s.server_id, s.uid);
  if nm is null and s.role <> 'admin' then raise exception 'Bitte gib zuerst deinen Namen an'; end if;
  if s.role = 'admin' and k = 'info' and coalesce(trim(p_who), '') <> '' then nm := trim(p_who); end if;
  if k = 'groups' then nm := ''; end if;
  if (select count(*) from public.items where list_id = p_list_id and deleted_at is null) >= 300 then raise exception 'Liste ist voll'; end if;
  insert into public.items(list_id, what, who, owner)
    values (p_list_id, left(trim(p_what), case when k = 'info' then 500 else 150 end),
            left(coalesce(nm, ''), 60), s.uid)
    returning * into i;
  return json_build_object('id', i.id, 'what', i.what, 'who', i.who, 'done', i.done, 'category', i.category,
    'created_at', i.created_at, 'capacity', i.capacity, 'mine', true,
    'device', case when s.role = 'admin' then public._device_tag(s.server_id, s.uid) end, 'blocked', false,
    'signups', case when k = 'groups' then '[]'::json end);
end $$;

-- ---------- Unterlisten (Mitmachen) ----------
create or replace function public.set_item_capacity(p_token text, p_id uuid, p_capacity int default null)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  if p_capacity is not null and (p_capacity < 1 or p_capacity > 200) then raise exception 'Anzahl zwischen 1 und 200'; end if;
  update public.items i set capacity = p_capacity from public.lists l
   where l.id = i.list_id and i.id = p_id and l.server_id = s.server_id;
  if not found then raise exception 'Unterliste nicht gefunden'; end if;
end $$;

create or replace function public.join_item(p_token text, p_item_id uuid)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); nm text; cap int; cnt int;
begin
  if s.role <> 'admin' and public._is_blocked(s.server_id, s.uid) then
    raise exception 'Dieses Gerät wurde von einem Admin gesperrt';
  end if;
  nm := public._my_name(s.server_id, s.uid);
  if nm is null then raise exception 'Bitte gib zuerst deinen Namen an'; end if;
  select i.capacity into cap from public.items i join public.lists l on l.id = i.list_id
   where i.id = p_item_id and i.deleted_at is null and l.deleted_at is null and l.kind = 'groups'
     and l.server_id = s.server_id and (s.role = 'admin' or public._member_can_see(l.date, l.show_from))
   for update of i;
  if not found then raise exception 'Unterliste nicht gefunden'; end if;
  if exists (select 1 from public.signups where item_id = p_item_id and uid = s.uid) then return; end if;
  select count(*) into cnt from public.signups where item_id = p_item_id;
  if cap is not null and cnt >= cap then raise exception 'Diese Unterliste ist schon voll'; end if;
  insert into public.signups(item_id, uid, name) values (p_item_id, s.uid, nm);
end $$;

create or replace function public.leave_item(p_token text, p_item_id uuid)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  delete from public.signups g using public.items i, public.lists l
   where g.item_id = p_item_id and g.uid = s.uid and i.id = g.item_id and l.id = i.list_id and l.server_id = s.server_id;
end $$;

-- Admin nimmt jemanden aus einer Unterliste raus
create or replace function public.kick_signup(p_token text, p_signup_id uuid)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  delete from public.signups g using public.items i, public.lists l
   where g.id = p_signup_id and i.id = g.item_id and l.id = i.list_id and l.server_id = s.server_id;
end $$;

-- Beim Sperren mit "alles löschen" auch die Anmeldungen des Geräts entfernen
create or replace function public.block_device(p_token text, p_item_id uuid, p_delete_all boolean default false)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); o text; w text; n int := 0;
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  select i.owner, i.what || coalesce(' – ' || nullif(i.who, ''), '') into o, w
    from public.items i join public.lists l on l.id = i.list_id
   where i.id = p_item_id and l.server_id = s.server_id;
  if o is null then raise exception 'Eintrag nicht gefunden'; end if;
  if o = s.uid then raise exception 'Du kannst dein eigenes Gerät nicht sperren'; end if;
  insert into public.blocked_devices(server_id, uid, sample) values (s.server_id, o, left(w, 200))
    on conflict (server_id, uid) do nothing;
  if p_delete_all then
    update public.items i set deleted_at = now()
      from public.lists l
     where l.id = i.list_id and l.server_id = s.server_id and i.owner = o and i.deleted_at is null;
    get diagnostics n = row_count;
    delete from public.signups g using public.items i, public.lists l
     where g.uid = o and i.id = g.item_id and l.id = i.list_id and l.server_id = s.server_id;
  end if;
  return json_build_object('deleted', n);
end $$;

-- ---------- Rechte ----------
revoke all on function public.set_my_name(text, text), public.get_profiles(text), public.reset_profile(text, text),
  public.update_my_server(text, text, text), public.set_item_capacity(text, uuid, int), public.join_item(text, uuid),
  public.leave_item(text, uuid), public.kick_signup(text, uuid) from public, authenticated;
grant execute on function public.set_my_name(text, text), public.get_profiles(text), public.reset_profile(text, text),
  public.update_my_server(text, text, text), public.set_item_capacity(text, uuid, int), public.join_item(text, uuid),
  public.leave_item(text, uuid), public.kick_signup(text, uuid) to anon;

notify pgrst, 'reload schema';
