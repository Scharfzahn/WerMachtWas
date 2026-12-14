-- Update 19 (nach update-18-ohne-passwort-schulplaner-pro-server.sql ausführen):
-- Admins können für andere Leute Einträge machen.
--  * Admin wählt eine Person (jemand, der sich schon mit Namen angemeldet hat) oder legt eine neue an.
--  * Neue Personen werden als „vorgemerkter Name“ gespeichert (Kennung "ph:…", kann sich kein Gerät geben).
--  * Meldet sich später jemand mit genau diesem Namen an (Name eingeben oder Schulplaner), bekommt er den Namen
--    und alle Einträge, die für ihn gemacht wurden.

-- ---------- Hilfsfunktionen ----------
-- Person zum Namen finden – gibt es sie noch nicht, wird ein vorgemerkter Name angelegt
create or replace function public._person_for(p_server uuid, p_name text)
returns public.profiles language plpgsql security definer set search_path = public, extensions as $$
declare n text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'); pr public.profiles;
begin
  if length(n) < 2 then raise exception 'Bitte gib einen Namen ein (mind. 2 Zeichen)'; end if;
  if length(n) > 40 then raise exception 'Der Name ist zu lang (max. 40 Zeichen)'; end if;
  select * into pr from public.profiles where server_id = p_server and lower(name) = lower(n);
  if found then return pr; end if;
  if (select count(*) from public.profiles where server_id = p_server and uid like 'ph:%') >= 300 then
    raise exception 'Zu viele vorgemerkte Namen – bitte erst nicht mehr benötigte unter 🗑️ → Namen entfernen';
  end if;
  insert into public.profiles(server_id, uid, name) values (p_server, 'ph:' || encode(extensions.gen_random_bytes(8), 'hex'), n)
    returning * into pr;
  return pr;
exception when unique_violation then
  select * into pr from public.profiles where server_id = p_server and lower(name) = lower(n);
  return pr;
end $$;

-- Ein vorgemerkter Name geht an die Person, die sich jetzt mit diesem Namen anmeldet (samt Einträgen)
create or replace function public._claim_placeholder(p_server uuid, p_uid text, p_name text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare ph text;
begin
  select uid into ph from public.profiles
   where server_id = p_server and uid like 'ph:%' and lower(name) = lower(p_name) and uid <> p_uid;
  if ph is null then return; end if;
  update public.items i set owner = p_uid, who = left(p_name, 60) from public.lists l
   where l.id = i.list_id and l.server_id = p_server and i.owner = ph;
  delete from public.profiles where server_id = p_server and uid = ph;
end $$;
revoke all on function public._person_for(uuid, text), public._claim_placeholder(uuid, text, text) from public, anon, authenticated;

-- ---------- Name festlegen: vorgemerkten Namen übernehmen ----------
create or replace function public.set_my_name(p_token text, p_name text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); n text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if s.uid like 'sp:%' then raise exception 'Dein Name kommt aus dem Schulplaner und kann hier nicht geändert werden'; end if;
  if length(n) < 2 then raise exception 'Bitte gib deinen Namen ein (mind. 2 Zeichen)'; end if;
  if length(n) > 40 then raise exception 'Der Name ist zu lang (max. 40 Zeichen)'; end if;
  if s.role <> 'admin' and public._my_name(s.server_id, s.uid) is not null then
    raise exception 'Dein Name ist schon gespeichert. Ein Admin kann ihn zurücksetzen.';
  end if;
  perform public._claim_placeholder(s.server_id, s.uid, n);
  if exists (select 1 from public.profiles where server_id = s.server_id and lower(name) = lower(n) and uid <> s.uid) then
    raise exception 'Den Namen „%“ gibt es hier schon. Nimm z. B. noch den Anfangsbuchstaben vom Nachnamen dazu.', n;
  end if;
  insert into public.profiles(server_id, uid, name) values (s.server_id, s.uid, n)
    on conflict (server_id, uid) do update set name = excluded.name;
  return json_build_object('name', n);
end $$;

-- Vorgemerkte Namen (noch von niemandem übernommen) – für die Namens-Abfrage
create or replace function public.get_free_names(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  return coalesce((select json_agg(name order by lower(name)) from public.profiles
                    where server_id = s.server_id and uid like 'ph:%'), '[]'::json);
end $$;

-- Namensliste für Admins (jetzt mit „vorgemerkt“)
create or replace function public.get_profiles(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  return coalesce((select json_agg(json_build_object(
      'device', public._device_tag(p.server_id, p.uid), 'name', p.name, 'created_at', p.created_at,
      'verified', p.verified, 'placeholder', p.uid like 'ph:%', 'me', p.uid = s.uid) order by lower(p.name))
    from public.profiles p where p.server_id = s.server_id), '[]'::json);
end $$;

-- ---------- Eintrag hinzufügen: Admins dürfen auf normalen Listen für andere eintragen ----------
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
  if k in ('info', 'groups') and s.role <> 'admin' then raise exception 'In diese Liste können nur Admins etwas eintragen'; end if;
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

-- ---------- Mit Schulplaner anmelden: vorgemerkten Namen übernehmen ----------
create or replace function public.login_schulplaner(p_ausweis text, p_server text, p_device_uid text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare cfg public.sso_config; sv public.servers; parts text[]; sig text; data json;
  spuid text; nm text; tok text; old text; frei text; n int := 1; rl text;
begin
  select * into cfg from public.sso_config where id = 1;
  if not cfg.enabled or cfg.key_hex is null then raise exception 'Die Anmeldung mit dem Schulplaner ist ausgeschaltet'; end if;
  sv := public._resolve_server(p_server);
  if sv.id is null then raise exception 'Server nicht gefunden'; end if;
  if not sv.sso_enabled then raise exception 'Auf diesem Server ist die Anmeldung mit dem Schulplaner ausgeschaltet'; end if;

  parts := string_to_array(coalesce(p_ausweis, ''), '.');
  if array_length(parts, 1) <> 2 or length(parts[1]) > 2000 then raise exception 'Ungültiger Ausweis vom Schulplaner'; end if;
  sig := rtrim(translate(encode(extensions.hmac(convert_to(parts[1], 'UTF8'), decode(cfg.key_hex, 'hex'), 'sha256'), 'base64'), '+/', '-_'), '=');
  if sig <> parts[2] then
    perform pg_sleep(0.5);
    raise exception 'Der Ausweis vom Schulplaner ist nicht echt (falscher Schlüssel?)';
  end if;
  begin
    data := convert_from(public._b64url_decode(parts[1]), 'UTF8')::json;
  exception when others then raise exception 'Ungültiger Ausweis vom Schulplaner';
  end;
  if coalesce(data->>'aud', '') <> 'wermachtwas' or coalesce(data->>'v', '') <> '1' then raise exception 'Ungültiger Ausweis vom Schulplaner'; end if;
  if (data->>'exp')::bigint < extract(epoch from now()) then raise exception 'Der Ausweis ist abgelaufen. Bitte nochmal anmelden.'; end if;
  if (data->>'iat')::bigint > extract(epoch from now()) + 300 then raise exception 'Ungültiger Ausweis vom Schulplaner'; end if;
  if coalesce(data->>'nonce', '') !~ '^[A-Za-z0-9_-]{16,80}$' or coalesce(data->>'sub', '') = '' then raise exception 'Ungültiger Ausweis vom Schulplaner'; end if;
  delete from public.sso_nonces where used_at < now() - interval '1 day';
  begin
    insert into public.sso_nonces(nonce) values (data->>'nonce');
  exception when unique_violation then raise exception 'Dieser Ausweis wurde schon benutzt. Bitte nochmal anmelden.';
  end;

  spuid := 'sp:' || left(regexp_replace(data->>'sub', '[^A-Za-z0-9_-]', '', 'g'), 60);
  nm := left(regexp_replace(trim(coalesce(data->>'name', '')), '\s+', ' ', 'g'), 40);
  if length(nm) < 2 then nm := 'Schulplaner-Nutzer'; end if;

  -- Bisheriges Gerät übernehmen: eigene Einträge, Anmeldungen und Sperre gehen auf das Schulplaner-Konto über
  old := nullif(left(coalesce(p_device_uid, ''), 40), '');
  if old is not null and old !~ '^sp:' and old ~ '^[A-Za-z0-9_-]+$' then
    update public.items i set owner = spuid from public.lists l
     where l.id = i.list_id and l.server_id = sv.id and i.owner = old;
    delete from public.signups g using public.items i, public.lists l
     where g.uid = old and i.id = g.item_id and l.id = i.list_id and l.server_id = sv.id
       and exists (select 1 from public.signups x where x.item_id = g.item_id and x.uid = spuid);
    update public.signups g set uid = spuid, name = nm from public.items i, public.lists l
     where g.uid = old and i.id = g.item_id and l.id = i.list_id and l.server_id = sv.id;
    if public._is_blocked(sv.id, old) then
      insert into public.blocked_devices(server_id, uid, sample) values (sv.id, spuid, 'übernommen von gesperrtem Gerät')
        on conflict (server_id, uid) do nothing;
    end if;
    delete from public.profiles where server_id = sv.id and uid = old;
  end if;

  -- Hat ein Admin den Namen schon für dich vorgemerkt, bekommst du seine Einträge
  perform public._claim_placeholder(sv.id, spuid, nm);

  -- Echter Name hat Vorrang: belegt jemand anderes den Namen nur selbst gewählt, bekommt er „(2)“ dazu
  if exists (select 1 from public.profiles where server_id = sv.id and lower(name) = lower(nm) and uid <> spuid) then
    if exists (select 1 from public.profiles where server_id = sv.id and lower(name) = lower(nm) and uid <> spuid and verified) then
      loop n := n + 1; frei := nm || ' (' || n || ')';
        exit when not exists (select 1 from public.profiles where server_id = sv.id and lower(name) = lower(frei) and uid <> spuid);
      end loop;
      nm := frei;   -- zwei echte Schulplaner-Konten mit gleichem Namen
    else
      loop n := n + 1; frei := nm || ' (' || n || ')';
        exit when not exists (select 1 from public.profiles where server_id = sv.id and lower(name) = lower(frei));
      end loop;
      update public.profiles set name = frei
       where server_id = sv.id and lower(name) = lower(nm) and uid <> spuid and not verified;
    end if;
  end if;
  insert into public.profiles(server_id, uid, name, verified) values (sv.id, spuid, nm, true)
    on conflict (server_id, uid) do update set name = excluded.name, verified = true;
  update public.signups g set name = nm from public.items i, public.lists l
   where g.uid = spuid and i.id = g.item_id and l.id = i.list_id and l.server_id = sv.id;

  tok := encode(extensions.gen_random_bytes(32), 'hex');
  delete from public.sessions where expires_at < now();
  rl := case when exists (select 1 from public.server_admins where server_id = sv.id and uid = spuid) then 'admin' else 'user' end;
  insert into public.sessions(token, role, uid, expires_at, server_id) values (tok, rl, spuid, now() + interval '30 days', sv.id);
  return json_build_object('token', tok, 'role', rl, 'uid', spuid, 'slug', sv.slug, 'name', nm);
end $$;

revoke all on function public.get_free_names(text) from public, authenticated;
grant execute on function public.get_free_names(text) to anon;

notify pgrst, 'reload schema';
