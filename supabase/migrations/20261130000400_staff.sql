create table private.staff_history (
  id uuid primary key default gen_random_uuid(),
  changed_at timestamptz not null default statement_timestamp(),
  actor uuid not null,
  subject uuid not null,
  action text not null check (action in ('alta','retirar','aprobar','revocar'))
);
alter table private.staff_history enable row level security;
revoke all on private.staff_history from public,anon,authenticated,service_role;

create function public.shelter_staff() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.can_manage_site_settings() then raise exception 'Acceso denegado' using errcode='42501'; end if;
  return jsonb_build_object(
    'staff', (select coalesce(jsonb_agg(jsonb_build_object('id',user_id,'super',can_manage_site,
      'approved',approved_totp_factor_id is not null) order by user_id),'[]') from private.admins),
    'history',(select coalesce(jsonb_agg(to_jsonb(h) order by h.changed_at desc,h.id desc),'[]')
      from (select * from private.staff_history order by changed_at desc,id desc limit 30) h));
end;
$$;

create function public.manage_shelter_staff(p_user uuid,p_action text,p_factor uuid default null) returns void
language plpgsql security definer set search_path='' as $$
declare target private.admins;
begin
  if not public.can_manage_site_settings() or p_user=auth.uid() then raise exception 'Acceso denegado' using errcode='42501'; end if;
  if not private.has_recent_site_totp() then raise exception 'Verifica tu autenticador' using errcode='PT403'; end if;
  if p_action='alta' then
    if not exists(select 1 from auth.users where id=p_user and email_confirmed_at is not null and not coalesce(is_anonymous,false) and deleted_at is null) then
      raise exception 'Cuenta no disponible' using errcode='22023';
    end if;
    insert into private.admins(user_id) values(p_user);
  else
    select * into target from private.admins where user_id=p_user for update;
    if not found or target.can_manage_site then raise exception 'Responsable protegido' using errcode='42501'; end if;
    case p_action
      when 'retirar' then delete from private.admins where user_id=p_user;
      when 'revocar' then update private.admins set approved_totp_factor_id=null where user_id=p_user;
      when 'aprobar' then
        if target.approved_totp_factor_id is not null or not exists(select 1 from auth.mfa_factors
          where id=p_factor and user_id=p_user and factor_type='totp' and status='verified') then
          raise exception 'Factor no disponible' using errcode='22023';
        end if;
        update private.admins set approved_totp_factor_id=p_factor where user_id=p_user;
      else raise exception 'Operación desconocida' using errcode='22023';
    end case;
  end if;
  insert into private.staff_history(actor,subject,action) values(auth.uid(),p_user,p_action);
end;
$$;
revoke all on function public.shelter_staff(),public.manage_shelter_staff(uuid,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.shelter_staff(),public.manage_shelter_staff(uuid,text,uuid) to authenticated;
