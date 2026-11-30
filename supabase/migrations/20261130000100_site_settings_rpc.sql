create function public.update_site_settings(p_revision uuid, p_settings jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  before public.site_settings;
  after public.site_settings;
  is_financial boolean;
  financial_keys constant text[] := array['YAPE_PLIN','YAPE_TITULAR','BANCO','CUENTA','CCI','CUENTA_TITULAR'];
begin
  if not public.can_manage_site_settings() then
    raise exception 'Acceso denegado' using errcode = '42501';
  end if;
  if p_settings is null or jsonb_typeof(p_settings) <> 'object' then
    raise exception 'Configuración inválida' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_each(p_settings) e
    where e.key <> all(financial_keys || array['WHATSAPP','INSTAGRAM','FACEBOOK','TIKTOK'])
      or jsonb_typeof(e.value) <> 'string'
      or length(e.value #>> '{}') > 250
      or (e.value #>> '{}') ~ '[[:cntrl:]]'
  ) or coalesce(p_settings->>'WHATSAPP','') !~ '^([1-9][0-9]{7,14})?$'
    or coalesce(p_settings->>'YAPE_PLIN','') !~ '^([0-9]{9})?$'
    or coalesce(p_settings->>'CUENTA','') !~ '^([0-9][0-9 -]{0,40})?$'
    or coalesce(p_settings->>'CCI','') !~ '^([0-9][0-9 -]{0,40})?$'
    or exists (select 1 from unnest(array['INSTAGRAM','FACEBOOK','TIKTOK']) k
      where coalesce(p_settings->>k,'') !~ '^(https://[A-Za-z0-9.-]+([/?#][^[:space:]]*)?)?$')
  then
    raise exception 'Configuración inválida' using errcode = '22023';
  end if;
  select * into strict before from public.site_settings where singleton for update;
  if before.revision is distinct from p_revision then
    raise exception 'La configuración cambió. Vuelve a cargarla.' using errcode = '40001';
  end if;
  if before.settings = p_settings then return to_jsonb(before); end if;
  select exists(select 1 from unnest(financial_keys) k
    where (before.settings->k) is distinct from (p_settings->k)) into is_financial;
  if is_financial and not private.has_recent_site_totp() then
    raise exception 'Confirma un TOTP reciente' using errcode = 'PT403';
  end if;
  update public.site_settings set settings = p_settings, revision = gen_random_uuid()
    where singleton returning * into after;
  insert into private.site_settings_history(actor, previous, current, financial)
    values (auth.uid(), before.settings, after.settings, is_financial);
  return to_jsonb(after);
end;
$$;
revoke all on function public.update_site_settings(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.update_site_settings(uuid,jsonb) to authenticated;

create function public.get_site_settings_history()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.can_manage_site_settings() then
    raise exception 'Acceso denegado' using errcode = '42501';
  end if;
  return (select coalesce(jsonb_agg(to_jsonb(h) order by h.changed_at desc, h.id desc), '[]')
    from (select * from private.site_settings_history order by changed_at desc, id desc limit 20) h);
end;
$$;
revoke all on function public.get_site_settings_history() from public, anon, authenticated;
grant execute on function public.get_site_settings_history() to authenticated;
