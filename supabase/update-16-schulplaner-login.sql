-- Update 16 (nach update-15-meine-seite.sql): „Mit Schulplaner anmelden“
-- Der Schulplaner stellt einen kurzen, mit HMAC-SHA256 unterschriebenen Ausweis aus:
--   base64url(JSON) "." base64url(HMAC(Schlüssel, base64url(JSON)))
-- JSON: { v:1, aud:"wermachtwas", sub, name, iat, exp, nonce }
-- Hier wird er geprüft. Schulplaner-Konten bekommen die Kennung "sp:<sub>" – auf jedem Gerät dieselbe.

create table if not exists public.sso_config (
  id int primary key default 1 check (id = 1),
  enabled boolean not null default false,
  url text not null default 'https://schulplaner.cyou/',
  key_hex text,
  updated_at timestamptz not null default now()
);
insert into public.sso_config(id) values (1) on conflict (id) do nothing;
alter table public.sso_config enable row level security;
revoke all on public.sso_config from anon, authenticated;

-- Schon benutzte Ausweise (jeder gilt nur einmal)
create table if not exists public.sso_nonces (
  nonce text primary key,
  used_at timestamptz not null default now()
);
alter table public.sso_nonces enable row level security;
revoke all on public.sso_nonces from anon, authenticated;

alter table public.profiles add column if not exists verified boolean not null default false;

create or replace function public._b64url_decode(p text)
returns bytea language sql immutable as $$
  select decode(rpad(translate(p, '-_', '+/'), ((length(p) + 3) / 4) * 4, '='), 'base64');
$$;
revoke all on function public._b64url_decode(text) from public, anon, authenticated;

-- ---------- Öffentlich: Gibt es den Knopf? ----------
create or replace function public.sso_info()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('enabled', enabled and key_hex is not null, 'url', url) from public.sso_config where id = 1;
$$;

-- ---------- Normale Anmeldung darf keine Schulplaner-Kennung übernehmen ----------
create or replace function public.login(p_password text, p_uid text default null, p_server text default '')
returns json language plpgsql security definer set search_path = public, extensions as $$
declare sv public.servers; r text; t text; u text;
begin
  sv := public._resolve_server(p_server);
  if sv.id is null then raise exception 'Server nicht gefunden'; end if;
  if sv.admin_pw_hash = extensions.crypt(p_password, sv.admin_pw_hash) then r := 'admin';
  elsif sv.user_pw_hash = extensions.crypt(p_password, sv.user_pw_hash) then r := 'user';
  else perform pg_sleep(0.7); raise exception 'Falsches Passwort' using errcode = '28P01';
  end if;
  t := encode(extensions.gen_random_bytes(32), 'hex');
  u := nullif(left(p_uid, 40), '');
  if u is null or u like 'sp:%' or u !~ '^[A-Za-z0-9_-]+$' then u := encode(extensions.gen_random_bytes(8), 'hex'); end if;
  delete from public.sessions where expires_at < now();
  insert into public.sessions(token, role, uid, expires_at, server_id) values (t, r, u, now() + interval '30 days', sv.id);
  return json_build_object('token', t, 'role', r, 'uid', u, 'slug', sv.slug);
end $$;

-- ---------- Mit Schulplaner anmelden ----------
create or replace function public.login_schulplaner(p_ausweis text, p_server text, p_device_uid text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare cfg public.sso_config; sv public.servers; parts text[]; sig text; data json;
  spuid text; nm text; tok text; old text; frei text; n int := 1;
begin
  select * into cfg from public.sso_config where id = 1;
  if not cfg.enabled or cfg.key_hex is null then raise exception 'Die Anmeldung mit dem Schulplaner ist ausgeschaltet'; end if;
  sv := public._resolve_server(p_server);
  if sv.id is null then raise exception 'Server nicht gefunden'; end if;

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
  insert into public.sessions(token, role, uid, expires_at, server_id) values (tok, 'user', spuid, now() + interval '30 days', sv.id);
  return json_build_object('token', tok, 'role', 'user', 'uid', spuid, 'slug', sv.slug, 'name', nm);
end $$;

-- ---------- me / Name: Schulplaner-Namen sind fest ----------
create or replace function public.me(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  return json_build_object('role', s.role, 'uid', s.uid,
    'server', (select name from public.servers where id = s.server_id),
    'emoji', (select emoji from public.servers where id = s.server_id),
    'name', public._my_name(s.server_id, s.uid),
    'verified', s.uid like 'sp:%',
    'blocked', s.role <> 'admin' and public._is_blocked(s.server_id, s.uid));
end $$;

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
      'verified', p.verified, 'me', p.uid = s.uid) order by lower(p.name))
    from public.profiles p where p.server_id = s.server_id), '[]'::json);
end $$;

-- ---------- Listen: ✓ für echte Schulplaner-Namen ----------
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
          'verified', i.owner like 'sp:%' and l.kind <> 'info',
          'device', case when adm then public._device_tag(s.server_id, i.owner) end,
          'blocked', case when adm then public._is_blocked(s.server_id, i.owner) end,
          'signups', case when l.kind = 'groups' then coalesce((select json_agg(json_build_object(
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

-- ---------- Haupt-Admin: Verbindung einrichten ----------
create or replace function public.super_get_sso(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._super(p_token);
begin
  return (select json_build_object('enabled', enabled, 'url', url, 'has_key', key_hex is not null, 'updated_at', updated_at)
            from public.sso_config where id = 1);
end $$;

create or replace function public.super_set_sso(p_token text, p_url text, p_key text default '', p_enabled boolean default true)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._super(p_token); u text := trim(coalesce(p_url, '')); k text := lower(trim(coalesce(p_key, '')));
begin
  if u !~ '^https://[a-z0-9.-]+(:[0-9]+)?(/.*)?$' then raise exception 'Die Schulplaner-Adresse muss mit https:// beginnen'; end if;
  if right(u, 1) <> '/' then u := u || '/'; end if;
  if k <> '' and k !~ '^[0-9a-f]{64}$' then raise exception 'Der Schlüssel muss 64 Zeichen lang sein (0–9, a–f) – direkt aus dem Schulplaner kopieren'; end if;
  update public.sso_config set url = u, key_hex = case when k <> '' then k else key_hex end,
    enabled = coalesce(p_enabled, false), updated_at = now() where id = 1;
  if coalesce(p_enabled, false) and (select key_hex from public.sso_config where id = 1) is null then
    raise exception 'Bitte zuerst den Schlüssel aus dem Schulplaner eintragen';
  end if;
  return public.super_get_sso(p_token);
end $$;

revoke all on function public.sso_info(), public.login_schulplaner(text, text, text),
  public.super_get_sso(text), public.super_set_sso(text, text, text, boolean) from public, authenticated;
grant execute on function public.sso_info(), public.login_schulplaner(text, text, text),
  public.super_get_sso(text), public.super_set_sso(text, text, text, boolean) to anon;

notify pgrst, 'reload schema';
