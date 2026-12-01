-- Update 11: Startseite mit Server-Auswahl (nach update-10-namen-unterlisten.sql ausführen)
--  * Es gibt keinen Haupt-Server mehr: der bisherige Haupt-Server (Link ohne /...) bekommt den Link /klasse8t
--  * Server können auf der Startseite gelistet werden (Name + Emoji, sonst nichts)

alter table public.servers add column if not exists listed boolean not null default true;

-- Bisherigen Haupt-Server auf /klasse8t umziehen (nur falls der Link noch frei ist)
update public.servers set slug = 'klasse8t'
 where slug = '' and not exists (select 1 from public.servers where slug = 'klasse8t');

-- Öffentliche Liste für die Startseite: nur Link, Name, Emoji
create or replace function public.public_servers()
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('slug', slug, 'name', name, 'emoji', emoji) order by lower(name)), '[]'::json)
    from public.servers where listed and slug <> '';
$$;

create or replace function public.super_servers(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._super(p_token);
begin
  return coalesce((select json_agg(json_build_object(
      'id', v.id, 'slug', v.slug, 'name', v.name, 'emoji', v.emoji, 'listed', v.listed, 'created_at', v.created_at,
      'lists', (select count(*) from public.lists l where l.server_id = v.id and l.deleted_at is null),
      'items', (select count(*) from public.items i join public.lists l on l.id = i.list_id
                where l.server_id = v.id and l.deleted_at is null and i.deleted_at is null)
    ) order by lower(v.name)) from public.servers v), '[]'::json);
end $$;

create or replace function public.super_set_server_listed(p_token text, p_id uuid, p_listed boolean)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._super(p_token);
begin
  update public.servers set listed = coalesce(p_listed, true) where id = p_id;
  if not found then raise exception 'Server nicht gefunden'; end if;
end $$;

revoke all on function public.public_servers(), public.super_set_server_listed(text, uuid, boolean) from public, authenticated;
grant execute on function public.public_servers(), public.super_set_server_listed(text, uuid, boolean) to anon;

notify pgrst, 'reload schema';
