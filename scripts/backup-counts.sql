select json_build_object(
  'animals', (select count(*) from public.animals),
  'animals_por_estado', (select coalesce(json_object_agg(estado, n), '{}') from (select estado, count(*) n from public.animals group by 1) s),
  'fotos_referenciadas', (select count(*) from public.animals, unnest(fotos)),
  'admins', (select count(*) from private.admins),
  'auth_users', (select count(*) from auth.users),
  'auth_factores', (select count(*) from auth.mfa_factors),
  'objetos', (select count(*) from storage.objects where bucket_id = 'animal-photos')
) as conteos;
