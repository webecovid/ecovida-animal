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
| B. Ensayo `scmcklebpywcujvxwvay` (us-east-1) | 9 migraciones aplicadas con la CLI. El historial coincide y las tildes son correctas. TLS cliente→pooler `aws-2-us-east-1.pooler.supabase.com`: TLSv1.3, `*.pooler.supabase.com` verificado con Supabase Root 2021 CA. Una CA errónea falla. Login `ecovida_alert_login` (contraseña generada en el llavero `ecovida-alert-pg-REF`, nunca mostrada): solo miembro de `ecovida_alert_sender`, 2 conexiones. Acceso denegado a tablas privadas, `auth`, `site_settings`, control y `is_admin`. Con el canal deshabilitado el cambio financiero falla (PT503). Ya habilitado, el evento ficticio `235f4f9c-312e-4fe3-a277-67271b573ba8` queda pendiente y el login técnico lo ve. | Pendiente: SMTP (Gmail temporal, ver ALERTAS_FINANCIERAS.md), probe, entrega, acuse y recepción. El pooler impone `statement_timeout` de 2 min (el valor del rol no se aplica). |
| B. Correo (ensayo, Gmail temporal) | SMTP_SSL 465 con TLSv1.3 y login correcto. Probe aceptado a las 02:56:18Z. Evento `235f4f9c-312e-4fe3-a277-67271b573ba8` enviado y con acuse (`delivered_at` 02:56:27Z). La segunda ejecución no reenvía nada. | Ejecutado con `scripts/alert-probe-local.sh` desde este Mac, el mismo script que usa Actions. El Python de python.org no trae CA, por eso el script local usa `/etc/ssl/cert.pem`; el runner de Ubuntu no lo necesita. **Pendiente: que el destinatario confirme haber recibido los 2 correos.** El canal financiero sigue habilitado solo en el ensayo. |
| CI local | `npm test` 3/3, unittest Python OK, lint OK. | Ejecutado por Claude Code en este Mac. |

## Pendiente (requiere autorización o intervención)

- **Fase A:** solo falta copiar la frase del llavero y el respaldo al lugar institucional acordado.
- **Fase B:** confirmar que llegaron los dos correos del ensayo. La prueba en GitHub Actions queda para la fase C, con secretos institucionales.
- **Node local:** `brew install libpq` actualizó `simdjson` a 5.3.0 (`libsimdjson.38`) y dejó `node` 25.2.0, que enlaza `libsimdjson.29`, sin poder arrancar. Resuelto con autorización: `node` global 26.13.1 y `node@22` 22.23.5 (keg-only) para el proyecto. Con Node 22, `npm ci`, pruebas 3/3, unittest, lint y build OK. CI usa 22.22.0.
- **Fase C – ventana de producción:** respaldo previo, `supabase migration repair --status applied 20261124000000 --remote` (válido porque la corrección cubre la única divergencia), `supabase db push --remote`, ajustes de Auth (registro desactivado, TOTP), PR `release/v1.3` → `main`, publicación en Cloudflare, verificación de MFA, catálogo, fotos y roles.
- **Recepción institucional** ([RECEPCION.md](RECEPCION.md)): ningún punto completado.

Login técnico (ejecutar en SQL Editor, escribiendo la contraseña solo allí):

```sql
create role ecovida_alert_login login password 'DESDE_EL_GESTOR' connection limit 2 in role ecovida_alert_sender;
```
