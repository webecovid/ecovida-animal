create function public.can_enroll_shelter_mfa()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.admins
    where user_id = (select auth.uid()) and approved_totp_factor_id is null
  );
$$;
revoke all on function public.can_enroll_shelter_mfa() from public, anon, authenticated;
grant execute on function public.can_enroll_shelter_mfa() to authenticated;
