-- Corrige textos con tildes doble-codificados al ejecutar el catálogo inicial en el editor SQL.
-- Idempotente: en una base creada por migraciones deja el mismo esquema.
alter table public.animals drop constraint if exists animals_tamano_check;
alter table public.animals add constraint animals_tamano_check
  check (tamano in ('', 'Pequeño', 'Mediano', 'Grande'));

create or replace function private.validate_animal()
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
