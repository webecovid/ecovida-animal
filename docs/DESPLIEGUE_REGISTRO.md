# Registro del despliegue V1.3

Retomar desde aquí. Base: `release/v1.3` = `50aa942`. Proyecto: `ywrwzdsodpgjexkjanro` (pooler `aws-1-us-west-2.pooler.supabase.com:5432`; el host directo solo tiene IPv6).

## Completado (2026-11-29, Claude Code como operador, sin cambios en producción)

| Paso | Resultado | Evidencia y límites |
| --- | --- | --- |
| 1. Estado | Rama y commit coinciden con origin. Historial remoto vacío. Dry-run: 9 migraciones pendientes (8 + corrección). | CLI 3.4.0, `migration list` y `db push --dry-run` remotos. |
| 2. Equivalencia del catálogo | **No equivalente.** Tablas, RLS, políticas de tabla y Storage, índices, trigger, permisos de `anon`/`authenticated` y bucket (privado, 5 MB, jpeg/png/webp) coinciden. Divergen: `animals_tamano_check` y `private.validate_animal()` guardan las tildes doble-codificadas (`PequeÃ±o`). Producción rechazaría hoy fichas de tamaño «Pequeño». | Volcado de esquema remoto (sin datos) frente a base local con solo la migración inicial; consulta de solo lectura con hex de la restricción. Diferencias aceptadas de plataforma: `public.rls_auto_enable()`/evento `ensure_rls`, privilegios por defecto más estrictos y `service_role` sin DML (ninguna migración lo usa), tablas internas de Storage por versión. |
| 2b. Corrección | `supabase/migrations/20261201000000_fix_catalog_encoding.sql` (idempotente). | Local: se reprodujo el estado de producción (sin diferencias en las líneas afectadas), se aplicaron las 7 migraciones + corrección y el esquema resultante es idéntico a una instalación limpia. |
| 3–4. Respaldo y recuperación | `scripts/backup-supabase.sh` (PostgreSQL public/private/auth sin sesiones ni tokens, Storage, recuentos, manifiesto SHA-256, cifrado AES-256 con frase en el llavero `ecovida-backup`) y `scripts/restore-rehearsal.sh` (stack local aislado, fotos primero, datos sin disparadores, comprobación de recuentos, hashes, fotos huérfanas, RLS y lectura anónima). | Ensayo con datos ficticios: `RESULTADO=OK`, 13 s. Sin coste. Aún no se ha respaldado producción. |
| 3–4. Copia real (autorizada) | Respaldo `ecovida-ywrwzdsodpgjexkjanro-20261130T023640Z.tar.gpg` en `~/EcovidaRespaldos` (27 archivos, 22 objetos). Restauración aislada `RESULTADO=OK`: 9 fichas, 1 admin, 2 usuarios, 9 fotos referenciadas y 22 objetos con hash idéntico, sin fotos huérfanas en fichas, RLS activo, 24 s. | 13 objetos de Storage no están referenciados por fichas (registrar o limpiar con el refugio). Producción tiene 0 factores TOTP: el admin actual necesitará alta y aprobación tras la migración MFA. Bloques vacíos de Auth se omiten al restaurar por diferencias de versión de GoTrue. Frase de cifrado: llavero `ecovida-backup`, pendiente de copiar al gestor institucional. |
| CI local | `npm test` 3/3, unittest Python OK, lint OK. | Ejecutado por Claude Code en este Mac. |

## Pendiente (requiere autorización o intervención)

- **Fase A:** solo falta copiar la frase del llavero y el respaldo al lugar institucional acordado.
- **Fase B – alertas en ensayo:** proyecto Supabase gratuito separado (o la decisión de probar el canal contra producción con la publicación financiera deshabilitada), `brew install libpq` para `psql`, buzón de confianza, contraseña de aplicación SMTP (Gmail: `smtp.gmail.com:465`), login técnico. En Actions usar el pooler: `PGUSER=ecovida_alert_login.<ref>`; comprobar que Supavisor acepta `PGOPTIONS` y `verify-full` con el CA de Supabase.
- **Fase C – ventana de producción:** respaldo previo, `supabase migration repair --status applied 20261124000000 --remote` (válido porque la corrección cubre la única divergencia), `supabase db push --remote`, ajustes de Auth (registro desactivado, TOTP), PR `release/v1.3` → `main`, publicación en Cloudflare, verificación de MFA, catálogo, fotos y roles.
- **Recepción institucional** ([RECEPCION.md](RECEPCION.md)): ningún punto completado.

Login técnico (ejecutar en SQL Editor, escribiendo la contraseña solo allí):

```sql
create role ecovida_alert_login login password 'DESDE_EL_GESTOR' connection limit 2 in role ecovida_alert_sender;
```
