-- Update 13 (nach update-12-server-uebergeben.sql):
-- Einen Server übergeben ("selbst verwalten" einschalten) darf nur noch der Haupt-Admin.
-- Server-Admins können die Übergabe nur zurückgeben (ausschalten), nicht selbst einschalten.

create or replace function public.set_my_server_self_managed(p_token text, p_current_admin_pw text, p_on boolean)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._session(p_token);
begin
  if s.role <> 'admin' then raise exception 'Nur für Admins'; end if;
  if coalesce(p_on, false) then
    raise exception 'Übergeben kann nur der Haupt-Admin auf der Verwaltungsseite';
  end if;
  perform public._check_admin_pw(s.server_id, p_current_admin_pw);
  update public.servers set self_managed = false where id = s.server_id;
end $$;

-- Haupt-Admin übergibt einen Server an dessen Admins. Danach kann er ihn nicht mehr ändern.
create or replace function public.super_hand_over_server(p_token text, p_id uuid)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare s public.sessions := public._super(p_token);
begin
  update public.servers set self_managed = true where id = p_id;
  if not found then raise exception 'Server nicht gefunden'; end if;
end $$;

revoke all on function public.super_hand_over_server(text, uuid) from public, authenticated;
grant execute on function public.super_hand_over_server(text, uuid) to anon;

notify pgrst, 'reload schema';
