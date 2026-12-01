-- Update 14 (nach update-13-uebergabe-nur-haupt-admin.sql):
-- Server-Admins können den Link (/klasse8t) ändern. Alte Links bleiben als Weiterleitung gültig.

create table if not exists public.server_aliases (
  slug text primary key,
  server_id uuid not null references public.servers(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.server_aliases enable row level security;
revoke all on public.server_aliases from anon, authenticated;

-- Server über aktuellen Link oder alten Link finden
create or replace function public._resolve_server(p_slug text)
returns public.servers language sql stable security definer set search_path = public as $$
  select s.* from public.servers s
   where s.slug = public._norm_slug(p_slug)
      or s.id = (select server_id from public.server_aliases where slug = public._norm_slug(p_slug))
   order by (s.slug = public._norm_slug(p_slug)) desc
   limit 1;
$$;

-- Neuen Link prüfen und setzen; alter Link wird zur Weiterleitung
create or replace function public._change_slug(p_server uuid, p_new text)
returns text language plpgsql security definer set search_path = public as $$
declare sl text := public._norm_slug(p_new); old text;
begin
  select slug into old from public.servers where id = p_server;
  if old is null then raise exception 'Server nicht gefunden'; end if;
  if sl = old then return sl; end if;
  if sl !~ '^[a-z0-9][a-z0-9-]{1,39}$' then raise exception 'Link nur mit a–z, 0–9 und -, mind. 2 Zeichen'; end if;
  if sl in ('admin', 'index', '404', 'supabase') then raise exception 'Dieser Link ist reserviert'; end if;
  if exists (select 1 from public.servers where slug = sl and id <> p_server)
     or exists (select 1 from public.server_aliases where slug = sl and server_id <> p_server) then
    raise exception 'Den Link /% gibt es schon', sl;
  end if;
  delete from public.server_aliases where slug = sl;               -- eigener alter Link wird wieder Hauptlink
  if old <> '' then
    insert into public.server_aliases(slug, server_id) values (old, p_server)
      on conflict (slug) do update set server_id = excluded.server_id;
  end if;
  update public.servers set slug = sl where id = p_server;
  return sl;
end $$;
revoke all on function public._resolve_server(text), public._change_slug(uuid, text) from public, anon, authenticated;

create or replace function public.server_info(p_server text default '')
returns json language sql security definer set search_path = public, extensions as $$
  select json_build_object('name', s.name, 'slug', s.slug, 'emoji', s.emoji,
           'aliases', coalesce((select json_agg(a.slug) from public.server_aliases a where a.server_id = s.id), '[]'::json))
    from public._resolve_server(p_server) s where s.id is not null;
$$;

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
  u := coalesce(nullif(left(p_uid, 40), ''), encode(extensions.gen_random_bytes(8), 'hex'));
  delete from public.sessions where expires_at < now();
  insert into public.sessions(token, role, uid, expires_at, server_id) values (t, r, u, now() + interval '30 days', sv.id);
  return json_build_object('token', t, 'role', r, 'uid', u, 'slug', sv.slug);
end $$;

-- Server-Admins: Link ändern
create or replace function public.set_my_server_slug(p_token text, p_slug text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  return json_build_object('slug', public._change_slug(s.server_id, p_slug));
end $$;

-- Haupt-Admin: beim Ändern des Links ebenfalls Weiterleitung anlegen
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
    if sl in ('admin', 'index', '404', 'supabase') then raise exception 'Dieser Link ist reserviert'; end if;
    if exists (select 1 from public.servers where slug = sl) or exists (select 1 from public.server_aliases where slug = sl) then
      raise exception 'Den Link /% gibt es schon', sl;
    end if;
    if coalesce(p_user_pw, '') = '' or coalesce(p_admin_pw, '') = '' then raise exception 'Beide Passwörter angeben'; end if;
    if (select count(*) from public.servers) >= 100 then raise exception 'Zu viele Server'; end if;
    insert into public.servers(slug, name, user_pw_hash, admin_pw_hash)
      values (sl, left(trim(p_name), 60), extensions.crypt(p_user_pw, extensions.gen_salt('bf')), extensions.crypt(p_admin_pw, extensions.gen_salt('bf')))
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

revoke all on function public.set_my_server_slug(text, text) from public, authenticated;
grant execute on function public.set_my_server_slug(text, text) to anon;

notify pgrst, 'reload schema';
