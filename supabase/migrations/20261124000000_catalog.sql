create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
grant usage on schema public to anon, authenticated;

create table private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table private.admins enable row level security;
revoke all on private.admins from public, anon, authenticated;

create function private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from private.admins where user_id = (select auth.uid()));
$$;
revoke all on function private.is_admin() from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;

create function public.is_shelter_admin()
returns boolean
language sql stable
set search_path = ''
as $$ select private.is_admin(); $$;
revoke all on function public.is_shelter_admin() from public, anon, authenticated;
grant execute on function public.is_shelter_admin() to authenticated;

create table public.animals (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(btrim(nombre)) between 1 and 100),
  especie text not null check (especie in ('perro', 'gato')),
  edad text not null default '' check (char_length(edad) <= 80),
  sexo text not null default '' check (sexo in ('', 'Macho', 'Hembra')),
  tamano text not null default '' check (tamano in ('', 'Pequeño', 'Mediano', 'Grande')),
  raza text not null default '' check (char_length(raza) <= 100),
  caracter text not null default '' check (char_length(caracter) <= 500),
  historia text not null default '' check (char_length(historia) <= 5000),
  salud text not null default '' check (char_length(salud) <= 500),
  enfermedades text not null default '' check (char_length(enfermedades) <= 2000),
  cuidados text not null default '' check (char_length(cuidados) <= 2000),
  estado text not null default 'disponible' check (estado in ('disponible', 'proceso', 'adoptado', 'oculto')),
  fotos text[] not null default '{}' check (
    coalesce(array_ndims(fotos), 1) = 1 and cardinality(fotos) <= 8
    and array_position(fotos, null) is null
  ),
  creado timestamptz not null default now(),
  version uuid not null default gen_random_uuid()
);

create function private.validate_animal()
returns trigger language plpgsql set search_path = '' as $$
declare path text;
begin
  foreach path in array new.fotos loop
    if path !~ ('^' || new.id::text || '/[a-f0-9-]{36}\.(jpg|png|webp)$') or not exists (
      select 1 from storage.objects where bucket_id = 'animal-photos' and name = path
    ) then
      raise exception 'Fotografía inválida o inexistente' using errcode = '23514';
    end if;
  end loop;
  new.version := gen_random_uuid();
  if tg_op = 'UPDATE' then new.creado := old.creado; end if;
  return new;
end;
$$;
revoke all on function private.validate_animal() from public, anon, authenticated;
create trigger validate_animal before insert or update on public.animals
for each row execute function private.validate_animal();

alter table public.animals enable row level security;
revoke all on public.animals from public, anon, authenticated;
grant select on public.animals to anon, authenticated;
grant insert, update, delete on public.animals to authenticated;

create policy "Visible catalogue" on public.animals for select to anon, authenticated
using (estado <> 'oculto');
create policy "Admin reads hidden animals" on public.animals for select to authenticated
using ((select private.is_admin()));
create policy "Admin creates animals" on public.animals for insert to authenticated
with check ((select private.is_admin()));
create policy "Admin updates animals" on public.animals for update to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin deletes animals" on public.animals for delete to authenticated
using ((select private.is_admin()));
create index animals_created_idx on public.animals (creado desc, id);
create index animals_photos_idx on public.animals using gin (fotos);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('animal-photos', 'animal-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Read catalogue photos" on storage.objects for select to anon, authenticated
using (bucket_id = 'animal-photos' and exists (
  select 1 from public.animals
  where estado <> 'oculto' and fotos @> array[storage.objects.name]
));
create policy "Admin reads managed photos" on storage.objects for select to authenticated
using (bucket_id = 'animal-photos' and (select private.is_admin()));
create policy "Admin uploads photos" on storage.objects for insert to authenticated
with check (
  bucket_id = 'animal-photos' and (select private.is_admin())
  and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|png|webp)$'
);
create policy "Admin deletes unlinked photos" on storage.objects for delete to authenticated
using (
  bucket_id = 'animal-photos' and (select private.is_admin())
  and not exists (select 1 from public.animals where fotos @> array[storage.objects.name])
);
