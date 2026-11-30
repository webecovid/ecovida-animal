create or replace function public.update_site_settings(p_revision uuid, p_settings jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  before public.site_settings;
  after public.site_settings;
  qr bytea;
  is_financial boolean;
  financial_keys constant text[] := array['YAPE_PLIN','YAPE_TITULAR','BANCO','CUENTA','CCI','CUENTA_TITULAR','QR_PNG','PLIN'];
begin
  if not public.can_manage_site_settings() then
    raise exception 'Acceso denegado' using errcode = '42501';
  end if;
  if p_settings is null or jsonb_typeof(p_settings) <> 'object' then
    raise exception 'Configuración inválida' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_each(p_settings) e
    where e.key <> all(financial_keys || array['WHATSAPP','VOLUNTARIADO','EMAIL','INSTAGRAM','FACEBOOK','TIKTOK'])
      or jsonb_typeof(e.value) <> 'string'
      or (e.key <> 'QR_PNG' and length(e.value #>> '{}') > 250)
      or (e.value #>> '{}') ~ '[[:cntrl:]]'
  ) or coalesce(p_settings->>'WHATSAPP','') !~ '^([1-9][0-9]{7,14})?$'
    or coalesce(p_settings->>'VOLUNTARIADO','') !~ '^([1-9][0-9]{7,14})?$'
    or coalesce(p_settings->>'EMAIL','') !~ '^([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[.][A-Za-z]{2,63})?$'
    or coalesce(p_settings->>'PLIN','') !~ '^([0-9]{9})?$'
    or coalesce(p_settings->>'YAPE_PLIN','') !~ '^([0-9]{9})?$'
    or coalesce(p_settings->>'CUENTA','') !~ '^([0-9][0-9 -]{0,40})?$'
    or (coalesce(p_settings->>'CCI','') <> '' and translate(p_settings->>'CCI',' -','') !~ '^[0-9]{20}$')
    or exists (select 1 from unnest(array['INSTAGRAM','FACEBOOK','TIKTOK']) k
      where coalesce(p_settings->>k,'') !~ '^(https://[A-Za-z0-9.-]+([/?#][^[:space:]]*)?)?$')
  then
    raise exception 'Configuración inválida' using errcode = '22023';
  end if;
  if coalesce(p_settings->>'QR_PNG','') <> '' then
    if length(p_settings->>'QR_PNG') > 65536 or (p_settings->>'QR_PNG') !~ '^[A-Za-z0-9+/]+={0,2}$' then
      raise exception 'QR inválido' using errcode='22023';
    end if;
    begin
      qr := decode(p_settings->>'QR_PNG','base64');
    exception when data_exception then
      raise exception 'QR inválido' using errcode='22023';
    end;
    if length(qr)<57 or substring(qr from 1 for 16) <> decode('89504e470d0a1a0a0000000d49484452','hex')
      or substring(qr from length(qr)-11 for 12) <> decode('0000000049454e44ae426082','hex')
      or get_byte(qr,16) <> 0 or get_byte(qr,17) <> 0 or get_byte(qr,20) <> 0 or get_byte(qr,21) <> 0
      or get_byte(qr,18)*256 + get_byte(qr,19) not between 1 and 1024
      or get_byte(qr,22)*256 + get_byte(qr,23) not between 1 and 1024 then
      raise exception 'QR inválido' using errcode='22023';
    end if;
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
