-- Update 18 (nach update-17-schulplaner-admins.sql):
--  * Server ohne Passwort für alle: Wer den Link kennt, kommt direkt rein (Admins melden sich weiter mit dem Admin-Passwort an)
--    user_pw_hash = NULL bedeutet "ohne Passwort". Bestehende Server behalten ihr Passwort.
--  * „Mit Schulplaner anmelden“ lässt sich pro Server ein-/ausschalten (sso_enabled, standardmäßig an wie bisher)

alter table public.servers alter column user_pw_hash drop not null;
alter table public.servers add column if not exists sso_enabled boolean not null default true;

-- ---------- Öffentliche Server-Infos: jetzt mit "open" und "sso_enabled" ----------
create or replace function public.server_info(p_server text default '')
returns json language sql security definer set search_path = public, extensions as $$
  select json_build_object('name', s.name, 'slug', s.slug, 'emoji', s.emoji,
           'open', s.user_pw_hash is null, 'sso_enabled', s.sso_enabled,
           'aliases', coalesce((select json_agg(a.slug) from public.server_aliases a where a.server_id = s.id), '[]'::json))
    from public._resolve_server(p_server) s where s.id is not null;
$$;

-- ---------- Betreten ohne Passwort (nur wenn der Server kein Passwort für alle hat) ----------
create or replace function public.login_open(p_uid text default null, p_server text default '')
returns json language plpgsql security definer set search_path = public, extensions as $$
declare sv public.servers; t text; u text;
begin
  sv := public._resolve_server(p_server);
  if sv.id is null then raise exception 'Server nicht gefunden'; end if;
  if sv.user_pw_hash is not null then raise exception 'Dieser Server braucht ein Passwort'; end if;
  t := encode(extensions.gen_random_bytes(32), 'hex');
  u := nullif(left(p_uid, 40), '');
  if u is null or u like 'sp:%' or u !~ '^[A-Za-z0-9_-]+$' then u := encode(extensions.gen_random_bytes(8), 'hex'); end if;
  delete from public.sessions where expires_at < now();
  insert into public.sessions(token, role, uid, expires_at, server_id) values (t, 'user', u, now() + interval '30 days', sv.id);
  return json_build_object('token', t, 'role', 'user', 'uid', u, 'slug', sv.slug);
end $$;

-- ---------- Mit Schulplaner anmelden: nur auf Servern, wo es eingeschaltet ist ----------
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

-- ---------- Server-Admins: eigene Einstellungen ----------
create or replace function public.get_my_server(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  return (select json_build_object('name', name, 'emoji', emoji, 'slug', slug, 'listed', listed, 'self_managed', self_managed,
                                   'open', user_pw_hash is null, 'sso_enabled', sso_enabled)
            from public.servers where id = s.server_id);
end $$;

create or replace function public.set_my_server_sso(p_token text, p_on boolean)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  update public.servers set sso_enabled = coalesce(p_on, true) where id = s.server_id;
end $$;

-- Ohne Passwort betreten an/aus. Aus = neues Passwort für alle nötig. Braucht das aktuelle Admin-Passwort.
create or replace function public.set_my_server_open(p_token text, p_current_admin_pw text, p_open boolean, p_user_pw text default '')
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); u text := coalesce(p_user_pw, '');
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  perform public._check_admin_pw(s.server_id, p_current_admin_pw);
  if coalesce(p_open, false) then
    update public.servers set user_pw_hash = null where id = s.server_id;
  else
    if exists (select 1 from public.servers where id = s.server_id and user_pw_hash is not null) then return; end if;
    if length(u) < 4 then raise exception 'Das Passwort für alle braucht mind. 4 Zeichen'; end if;
    if exists (select 1 from public.servers where id = s.server_id and admin_pw_hash = extensions.crypt(u, admin_pw_hash)) then
      raise exception 'Das Passwort für alle darf nicht das Admin-Passwort sein';
    end if;
    update public.servers set user_pw_hash = extensions.crypt(u, extensions.gen_salt('bf')) where id = s.server_id;
    delete from public.sessions where server_id = s.server_id and role = 'user';
  end if;
end $$;

-- Passwörter ändern: ein neues Passwort für alle schaltet "ohne Passwort" automatisch aus (Rest wie bisher)

-- ---------- Haupt-Admin (/admin) ----------
-- Neuer Server darf ohne Passwort für alle angelegt werden (leer = ohne Passwort)
create or replace function public.super_save_server(p_token text, p_id uuid, p_name text, p_slug text,
  p_user_pw text default '', p_admin_pw text default '')
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._super(p_token); v public.servers; sl text := public._norm_slug(p_slug);
begin
  if p_id is not null then perform public._assert_not_self_managed(p_id); end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Name fehlt'; end if;
  if coalesce(p_user_pw, '') <> '' and length(p_user_pw) < 4 then raise exception 'Passwort zu kurz (mind. 4 Zeichen)'; end if;
  if coalesce(p_admin_pw, '') <> '' and length(p_admin_pw) < 4 then raise exception 'Passwort zu kurz (mind. 4 Zeichen)'; end if;
  if coalesce(p_user_pw, '') <> '' and p_user_pw = p_admin_pw then raise exception 'Schüler- und Admin-Passwort müssen verschieden sein'; end if;

  if p_id is null then
    if sl !~ '^[a-z0-9][a-z0-9-]{1,39}$' then raise exception 'Link nur mit a–z, 0–9 und -, mind. 2 Zeichen'; end if;
    if sl in ('admin', 'index', '404', 'supabase', 'meine-seite', 'meineseite', 'ich', 'me') then raise exception 'Dieser Link ist reserviert'; end if;
    if exists (select 1 from public.servers where slug = sl) or exists (select 1 from public.server_aliases where slug = sl) then
      raise exception 'Den Link /% gibt es schon', sl;
    end if;
    if coalesce(p_admin_pw, '') = '' then raise exception 'Admin-Passwort angeben'; end if;
    if (select count(*) from public.servers) >= 100 then raise exception 'Zu viele Server'; end if;
    insert into public.servers(slug, name, user_pw_hash, admin_pw_hash)
      values (sl, left(trim(p_name), 60),
              case when coalesce(p_user_pw, '') = '' then null else extensions.crypt(p_user_pw, extensions.gen_salt('bf')) end,
              extensions.crypt(p_admin_pw, extensions.gen_salt('bf')))
      returning * into v;
  else
    select * into v from public.servers where id = p_id;
    if not found then raise exception 'Server nicht gefunden'; end if;
    sl := public._change_slug(p_id, sl);
    update public.servers set name = left(trim(p_name), 60) where id = p_id;
    if coalesce(p_user_pw, '') <> '' then
      update public.servers set user_pw_hash = extensions.crypt(p_user_pw, extensions.gen_salt('bf')) where id = p_id;
      delete from public.sessions where server_id = p_id and role = 'user';
    end if;
    if coalesce(p_admin_pw, '') <> '' then
      update public.servers set admin_pw_hash = extensions.crypt(p_admin_pw, extensions.gen_salt('bf')) where id = p_id;
      delete from public.sessions where server_id = p_id and role = 'admin';
    end if;
  end if;
  return json_build_object('id', v.id, 'slug', sl);
end $$;

-- Zugang eines Servers: ohne Passwort (p_open) und Schulplaner-Anmeldung (p_sso)
-- p_open = false bei einem Server ohne Passwort braucht ein neues Passwort (p_user_pw)
create or replace function public.super_set_server_access(p_token text, p_id uuid, p_open boolean, p_sso boolean, p_user_pw text default '')
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._super(p_token); u text := coalesce(p_user_pw, '');
begin
  perform public._assert_not_self_managed(p_id);
  if not exists (select 1 from public.servers where id = p_id) then raise exception 'Server nicht gefunden'; end if;
  update public.servers set sso_enabled = coalesce(p_sso, true) where id = p_id;
  if coalesce(p_open, false) then
    update public.servers set user_pw_hash = null where id = p_id;
  elsif exists (select 1 from public.servers where id = p_id and user_pw_hash is null) then
    if length(u) < 4 then raise exception 'Passwort für alle fehlt (mind. 4 Zeichen)'; end if;
    if exists (select 1 from public.servers where id = p_id and admin_pw_hash = extensions.crypt(u, admin_pw_hash)) then
      raise exception 'Schüler- und Admin-Passwort müssen verschieden sein';
    end if;
    update public.servers set user_pw_hash = extensions.crypt(u, extensions.gen_salt('bf')) where id = p_id;
    delete from public.sessions where server_id = p_id and role = 'user';
  end if;
end $$;

create or replace function public.super_servers(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._super(p_token);
begin
  return coalesce((select json_agg(json_build_object(
      'id', v.id, 'slug', v.slug, 'name', v.name, 'emoji', v.emoji, 'listed', v.listed,
      'self_managed', v.self_managed, 'created_at', v.created_at,
      'open', v.user_pw_hash is null, 'sso_enabled', v.sso_enabled,
      'lists', (select count(*) from public.lists l where l.server_id = v.id and l.deleted_at is null),
      'items', (select count(*) from public.items i join public.lists l on l.id = i.list_id
                where l.server_id = v.id and l.deleted_at is null and i.deleted_at is null)
    ) order by lower(v.name)) from public.servers v), '[]'::json);
end $$;

revoke all on function public.login_open(text, text), public.set_my_server_sso(text, boolean),
  public.set_my_server_open(text, text, boolean, text), public.super_set_server_access(text, uuid, boolean, boolean, text)
  from public, authenticated;
grant execute on function public.login_open(text, text), public.set_my_server_sso(text, boolean),
  public.set_my_server_open(text, text, boolean, text), public.super_set_server_access(text, uuid, boolean, boolean, text)
  to anon;

notify pgrst, 'reload schema';
