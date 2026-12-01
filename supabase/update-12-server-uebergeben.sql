-- Update 12: Server komplett an seine Admins übergeben (nach update-11-startseite.sql ausführen)
--  * Server-Admins ändern Passwörter und Startseiten-Sichtbarkeit selbst
--  * "Selbst verwalten" (self_managed): danach kann der Haupt-Admin über /admin an diesem Server nichts mehr ändern

alter table public.servers add column if not exists self_managed boolean not null default false;

-- Prüft das aktuelle Admin-Passwort des eigenen Servers
create or replace function public._check_admin_pw(p_server uuid, p_pw text)
returns void language plpgsql stable security definer set search_path = public, extensions as $$
begin
  if not exists (select 1 from public.servers where id = p_server
                 and admin_pw_hash = extensions.crypt(coalesce(p_pw, ''), admin_pw_hash)) then
    perform pg_sleep(0.7);
    raise exception 'Das aktuelle Admin-Passwort stimmt nicht';
  end if;
end $$;

create or replace function public._assert_not_self_managed(p_id uuid)
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if exists (select 1 from public.servers where id = p_id and self_managed) then
    raise exception 'Dieser Server wird von seinen eigenen Admins verwaltet';
  end if;
end $$;
revoke all on function public._check_admin_pw(uuid, text), public._assert_not_self_managed(uuid) from public, anon, authenticated;

-- Einstellungen des eigenen Servers lesen (für den Dialog)
create or replace function public.get_my_server(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  return (select json_build_object('name', name, 'emoji', emoji, 'slug', slug, 'listed', listed, 'self_managed', self_managed)
            from public.servers where id = s.server_id);
end $$;

create or replace function public.set_my_server_listed(p_token text, p_listed boolean)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  update public.servers set listed = coalesce(p_listed, true) where id = s.server_id;
end $$;

-- Passwörter ändern. Leer = unverändert. Braucht immer das aktuelle Admin-Passwort.
create or replace function public.change_my_server_passwords(p_token text, p_current_admin_pw text,
  p_user_pw text default '', p_admin_pw text default '')
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token); u text := coalesce(p_user_pw, ''); a text := coalesce(p_admin_pw, '');
  n_user int := 0; n_admin int := 0;
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  perform public._check_admin_pw(s.server_id, p_current_admin_pw);
  if u = '' and a = '' then raise exception 'Bitte ein neues Passwort eingeben'; end if;
  if u <> '' and length(u) < 4 then raise exception 'Das Passwort für alle braucht mind. 4 Zeichen'; end if;
  if a <> '' and length(a) < 8 then raise exception 'Das Admin-Passwort braucht mind. 8 Zeichen'; end if;
  -- Die beiden Passwörter dürfen nicht gleich sein (auch nicht mit dem jeweils bestehenden)
  if u <> '' and (u = a or (a = '' and exists (select 1 from public.servers where id = s.server_id
                   and admin_pw_hash = extensions.crypt(u, admin_pw_hash)))) then
    raise exception 'Das Passwort für alle darf nicht das Admin-Passwort sein';
  end if;
  if a <> '' and u = '' and exists (select 1 from public.servers where id = s.server_id
                   and user_pw_hash = extensions.crypt(a, user_pw_hash)) then
    raise exception 'Das Admin-Passwort darf nicht das Passwort für alle sein';
  end if;
  if u <> '' then
    update public.servers set user_pw_hash = extensions.crypt(u, extensions.gen_salt('bf')) where id = s.server_id;
    delete from public.sessions where server_id = s.server_id and role = 'user';
    get diagnostics n_user = row_count;
  end if;
  if a <> '' then
    update public.servers set admin_pw_hash = extensions.crypt(a, extensions.gen_salt('bf')) where id = s.server_id;
    -- alle anderen Admins abmelden, die eigene Sitzung bleibt
    delete from public.sessions where server_id = s.server_id and role = 'admin' and token <> p_token;
    get diagnostics n_admin = row_count;
  end if;
  return json_build_object('logged_out_users', n_user, 'logged_out_admins', n_admin);
end $$;

-- "Selbst verwalten" ein-/ausschalten (aktuelles Admin-Passwort nötig)
create or replace function public.set_my_server_self_managed(p_token text, p_current_admin_pw text, p_on boolean)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  perform public._check_admin_pw(s.server_id, p_current_admin_pw);
  update public.servers set self_managed = coalesce(p_on, false) where id = s.server_id;
end $$;

-- ---------- Haupt-Admin (/admin): bei selbst verwalteten Servern gesperrt ----------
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

  if p_id is not null then
    select * into v from public.servers where id = p_id;
    if not found then raise exception 'Server nicht gefunden'; end if;
  end if;

  if sl !~ '^[a-z0-9][a-z0-9-]{1,39}$' then raise exception 'Link nur mit a–z, 0–9 und -, mind. 2 Zeichen'; end if;
  if sl in ('admin', 'index', '404', 'supabase') then raise exception 'Dieser Link ist reserviert'; end if;
  if exists (select 1 from public.servers where slug = sl and id is distinct from p_id) then raise exception 'Link ist schon vergeben'; end if;

  if p_id is null then
    if coalesce(p_user_pw, '') = '' or coalesce(p_admin_pw, '') = '' then raise exception 'Beide Passwörter angeben'; end if;
    if (select count(*) from public.servers) >= 100 then raise exception 'Zu viele Server'; end if;
    insert into public.servers(slug, name, user_pw_hash, admin_pw_hash)
      values (sl, left(trim(p_name), 60), extensions.crypt(p_user_pw, extensions.gen_salt('bf')), extensions.crypt(p_admin_pw, extensions.gen_salt('bf')))
      returning * into v;
  else
    update public.servers set slug = sl, name = left(trim(p_name), 60) where id = p_id;
    if coalesce(p_user_pw, '') <> '' then
      update public.servers set user_pw_hash = extensions.crypt(p_user_pw, extensions.gen_salt('bf')) where id = p_id;
      delete from public.sessions where server_id = p_id and role = 'user';
    end if;
    if coalesce(p_admin_pw, '') <> '' then
      update public.servers set admin_pw_hash = extensions.crypt(p_admin_pw, extensions.gen_salt('bf')) where id = p_id;
      delete from public.sessions where server_id = p_id and role = 'admin';
    end if;
  end if;
  return json_build_object('id', coalesce(v.id, p_id), 'slug', sl);
end $$;

create or replace function public.super_delete_server(p_token text, p_id uuid)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._super(p_token);
begin
  perform public._assert_not_self_managed(p_id);
  delete from public.servers where id = p_id;
end $$;

create or replace function public.super_set_server_emoji(p_token text, p_id uuid, p_emoji text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._super(p_token);
begin
  perform public._assert_not_self_managed(p_id);
  update public.servers set emoji = coalesce(nullif(left(trim(coalesce(p_emoji, '')), 16), ''), '🥐') where id = p_id;
  if not found then raise exception 'Server nicht gefunden'; end if;
end $$;

create or replace function public.super_set_server_listed(p_token text, p_id uuid, p_listed boolean)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._super(p_token);
begin
  perform public._assert_not_self_managed(p_id);
  update public.servers set listed = coalesce(p_listed, true) where id = p_id;
  if not found then raise exception 'Server nicht gefunden'; end if;
end $$;

create or replace function public.super_servers(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._super(p_token);
begin
  return coalesce((select json_agg(json_build_object(
      'id', v.id, 'slug', v.slug, 'name', v.name, 'emoji', v.emoji, 'listed', v.listed,
      'self_managed', v.self_managed, 'created_at', v.created_at,
      'lists', (select count(*) from public.lists l where l.server_id = v.id and l.deleted_at is null),
      'items', (select count(*) from public.items i join public.lists l on l.id = i.list_id
                where l.server_id = v.id and l.deleted_at is null and i.deleted_at is null)
    ) order by lower(v.name)) from public.servers v), '[]'::json);
end $$;

revoke all on function public.get_my_server(text), public.set_my_server_listed(text, boolean),
  public.change_my_server_passwords(text, text, text, text), public.set_my_server_self_managed(text, text, boolean)
  from public, authenticated;
grant execute on function public.get_my_server(text), public.set_my_server_listed(text, boolean),
  public.change_my_server_passwords(text, text, text, text), public.set_my_server_self_managed(text, text, boolean)
  to anon;

notify pgrst, 'reload schema';
