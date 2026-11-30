alter table private.admins add column can_manage_site boolean not null default false;

create table public.site_settings (
  singleton boolean primary key default true check (singleton),
  revision uuid not null default gen_random_uuid(),
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object')
);
insert into public.site_settings default values;
alter table public.site_settings enable row level security;
revoke all on public.site_settings from public, anon, authenticated;
grant select on public.site_settings to anon, authenticated;
create policy "Read public site settings" on public.site_settings for select to anon, authenticated using (true);

create table private.site_settings_history (
  id uuid primary key default gen_random_uuid(),
  changed_at timestamptz not null default statement_timestamp(),
  actor uuid not null,
  previous jsonb not null,
  current jsonb not null,
  financial boolean not null
);
alter table private.site_settings_history enable row level security;
revoke all on private.site_settings_history from public, anon, authenticated;

create function public.can_manage_site_settings()
returns boolean language sql stable security definer set search_path = ''
as $$
  select private.is_admin() and exists (
    select 1 from private.admins where user_id = (select auth.uid()) and can_manage_site
  );
$$;
revoke all on function public.can_manage_site_settings() from public, anon, authenticated;
grant execute on function public.can_manage_site_settings() to authenticated;

create function private.has_recent_site_totp()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.mfa_amr_claims
    where session_id = case
      when (auth.jwt()->>'session_id') ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      then (auth.jwt()->>'session_id')::uuid
    end and authentication_method in ('mfa/totp', 'totp')
    and updated_at between statement_timestamp() - interval '5 minutes' and statement_timestamp()
  ) and exists (
    select 1 from jsonb_array_elements(
      case when jsonb_typeof(auth.jwt()->'amr') = 'array' then auth.jwt()->'amr' else '[]'::jsonb end
    ) as claim(value)
    where claim.value->>'method' in ('mfa/totp', 'totp')
      and case when (claim.value->>'timestamp') ~ '^[0-9]{1,12}$'
               then (claim.value->>'timestamp')::bigint end
          between extract(epoch from statement_timestamp() - interval '5 minutes')
              and extract(epoch from statement_timestamp())
  );
$$;
revoke all on function private.has_recent_site_totp() from public, anon, authenticated;
