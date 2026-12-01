-- Update 17 (nach update-16-schulplaner-login.sql): Admin-Rechte für Schulplaner-Konten
--  * Wer als Admin eingeloggt war und sich dann mit dem Schulplaner anmeldet, nimmt die Rechte mit (link_admin)
--  * Oder: mit dem Schulplaner eingeloggt + einmal Admin-Passwort eingeben (become_admin)
--  * Admins sehen/entfernen diese Schulplaner-Admins in den Server-Einstellungen

create table if not exists public.server_admins (
  server_id uuid not null references public.servers(id) on delete cascade,
  uid text not null,
  granted_at timestamptz not null default now(),
  primary key (server_id, uid)
);
alter table public.server_admins enable row level security;
revoke all on public.server_admins from anon, authenticated;

create or replace function public.login_schulplaner(p_ausweis text, p_server text, p_device_uid text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare cfg public.sso_config; sv public.servers; parts text[]; sig text; data json;
  spuid text; nm text; tok text; old text; frei text; n int := 1; rl text;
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
  rl := case when exists (select 1 from public.server_admins where server_id = sv.id and uid = spuid) then 'admin' else 'user' end;
  insert into public.sessions(token, role, uid, expires_at, server_id) values (tok, rl, spuid, now() + interval '30 days', sv.id);
  return json_build_object('token', tok, 'role', rl, 'uid', spuid, 'slug', sv.slug, 'name', nm);
end $$;

-- Admin-Rechte aus der vorherigen Admin-Anmeldung (Admin-Passwort) übernehmen
create or replace function public.link_admin(p_token text, p_prev_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.uid not like 'sp:%' then raise exception 'Nur für Schulplaner-Anmeldungen'; end if;
  if not exists (select 1 from public.sessions where token = p_prev_token and expires_at > now()
                 and role = 'admin' and server_id = s.server_id) then
    return json_build_object('role', s.role);
  end if;
  insert into public.server_admins(server_id, uid) values (s.server_id, s.uid) on conflict do nothing;
  update public.sessions set role = 'admin' where token = p_token;
  delete from public.sessions where token = p_prev_token;
  return json_build_object('role', 'admin');
end $$;

-- Mit dem Admin-Passwort des Servers freischalten
create or replace function public.become_admin(p_token text, p_admin_pw text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.uid not like 'sp:%' then raise exception 'Erst mit dem Schulplaner anmelden'; end if;
  if not exists (select 1 from public.servers where id = s.server_id
                 and admin_pw_hash = extensions.crypt(coalesce(p_admin_pw, ''), admin_pw_hash)) then
    perform pg_sleep(0.7);
    raise exception 'Das Admin-Passwort stimmt nicht';
  end if;
  insert into public.server_admins(server_id, uid) values (s.server_id, s.uid) on conflict do nothing;
  update public.sessions set role = 'admin' where token = p_token;
  return json_build_object('role', 'admin');
end $$;

create or replace function public.get_sp_admins(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  return coalesce((select json_agg(json_build_object(
      'device', public._device_tag(a.server_id, a.uid),
      'name', coalesce(public._my_name(a.server_id, a.uid), 'Schulplaner-Konto'),
      'granted_at', a.granted_at, 'me', a.uid = s.uid) order by a.granted_at)
    from public.server_admins a where a.server_id = s.server_id), '[]'::json);
end $$;

create or replace function public.remove_sp_admin(p_token text, p_device text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); u text;
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  select uid into u from public.server_admins where server_id = s.server_id and public._device_tag(server_id, uid) = p_device;
  if u is null then raise exception 'Nicht gefunden'; end if;
  delete from public.server_admins where server_id = s.server_id and uid = u;
  update public.sessions set role = 'user' where server_id = s.server_id and uid = u;
end $$;

revoke all on function public.link_admin(text, text), public.become_admin(text, text),
  public.get_sp_admins(text), public.remove_sp_admin(text, text) from public, authenticated;
grant execute on function public.link_admin(text, text), public.become_admin(text, text),
  public.get_sp_admins(text), public.remove_sp_admin(text, text) to anon;

notify pgrst, 'reload schema';
