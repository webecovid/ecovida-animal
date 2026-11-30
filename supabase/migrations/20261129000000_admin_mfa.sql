alter table private.admins add column approved_totp_factor_id uuid;

create or replace function private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  with claims as (select auth.uid() as user_id, auth.jwt() as jwt)
  select exists (
    select 1
    from claims c
    join private.admins a on a.user_id = c.user_id
    join auth.sessions s on s.user_id = a.user_id and s.id = case
      when (c.jwt ->> 'session_id') ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      then (c.jwt ->> 'session_id')::uuid
    end
    join auth.mfa_factors f on f.id = a.approved_totp_factor_id
      and f.id = s.factor_id and f.user_id = a.user_id
    where c.jwt ->> 'aal' = 'aal2'
      and s.aal = 'aal2'
      and (s.not_after is null or s.not_after > statement_timestamp())
      and f.factor_type = 'totp' and f.status = 'verified'
  );
$$;
