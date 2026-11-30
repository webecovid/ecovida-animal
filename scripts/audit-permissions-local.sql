\set ON_ERROR_STOP on
begin;
do $$
declare t text; r text; p text; n integer;
begin
  foreach t in array array['private.admins','private.site_settings_history','public.animals','storage.objects','public.site_settings'] loop
    if not (select relrowsecurity from pg_class where oid=t::regclass) then raise exception 'RLS %',t; end if;
  end loop;
  foreach r in array array['anon','authenticated'] loop
    foreach p in array array['INSERT','UPDATE','DELETE','TRUNCATE','TRIGGER'] loop
      foreach t in array array['private.admins','private.site_settings_history','public.site_settings'] loop
        if has_table_privilege(r,t,p) then raise exception 'grant % % %',r,t,p; end if;
      end loop;
    end loop;
    if has_table_privilege(r,'private.admins','SELECT') or has_table_privilege(r,'private.site_settings_history','SELECT') then raise exception 'lectura privada %',r; end if;
  end loop;
  if has_schema_privilege('authenticated','private','CREATE') or has_function_privilege('anon','public.update_site_settings(uuid,jsonb)','EXECUTE') then raise exception 'permiso inesperado'; end if;
  select count(*) into n from pg_proc where oid = any(array['private.is_admin()'::regprocedure,'public.can_manage_site_settings()'::regprocedure,'private.has_recent_site_totp()'::regprocedure,'public.update_site_settings(uuid,jsonb)'::regprocedure,'public.get_site_settings_history()'::regprocedure]) and prosecdef and proconfig is not null;
  if n<>5 then raise exception 'definición inesperada'; end if;
end $$;
rollback;
