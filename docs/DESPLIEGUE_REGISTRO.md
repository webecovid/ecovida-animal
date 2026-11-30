# Registro del despliegue V1.3

Retomar desde aquí. Commit candidato: `ecce886` en `release/v1.3` (solo local; `origin/release/v1.3` = `50aa942`). Producción: `ywrwzdsodpgjexkjanro`, pooler `aws-1-us-west-2.pooler.supabase.com:5432`. Ensayo: `scmcklebpywcujvxwvay`, pooler `aws-2-us-east-1.pooler.supabase.com:5432`. Los hosts directos solo tienen IPv6. Operador: Claude Code, bajo supervisión del responsable del despliegue.

## Estado de producción

Sin cambios. Verificado por última vez el 2026-11-30 antes de la ventana: referencia correcta, 0 de 9 migraciones registradas, esquema idéntico al del análisis, 9 fichas, 22 objetos, 1 admin, 2 usuarios, 0 factores TOTP.

## Fases completadas

| Fase | Resultado | Evidencia y límites |
| --- | --- | --- |
| Estado inicial | El historial remoto está vacío. El dry-run lista 9 migraciones: las 8 de V1.1–V1.3 y la corrección. | CLI 3.4.0, `migration list` y `db push --dry-run` remotos. |
| Equivalencia del catálogo | **Divergente en un punto.** Tablas, RLS, políticas de tabla y Storage, índices, trigger, permisos de `anon`/`authenticated` y bucket (privado, 5 MB, jpeg/png/webp) coinciden. `animals_tamano_check` y `private.validate_animal()` tienen las tildes doble-codificadas (`PequeÃ±o`), por lo que producción rechaza las fichas «Pequeño». | Volcado de esquema remoto, sin datos, comparado con una base local que solo tiene la migración inicial, más el hex de la restricción. Se aceptan las diferencias propias de la plataforma: `rls_auto_enable`/`ensure_rls`, privilegios por defecto más estrictos, `service_role` sin DML (ninguna migración lo usa) y tablas internas de Storage. |
| Corrección | `20261201000000_fix_catalog_encoding.sql`, idempotente. Con ella, la reconciliación de la migración inicial queda justificada. | En local se reprodujo el estado de producción y se aplicaron encima las 8 migraciones pendientes (las 7 de V1.1–V1.3 y la corrección). El esquema resultante es idéntico al de una instalación limpia. |
| Respaldo y recuperación | Scripts `backup-supabase.sh` y `restore-rehearsal.sh`. Respaldo real `~/EcovidaRespaldos/ecovida-ywrwzdsodpgjexkjanro-20261130T023640Z.tar.gpg` (27 archivos, 22 objetos) restaurado en un stack local aislado con `RESULTADO=OK` en 24 s: recuentos iguales, hash de objetos idéntico, ninguna ficha sin su foto, RLS activo y sin lectura anónima de fichas ocultas. | El respaldo excluye las sesiones y los tokens de Auth. Hay 13 objetos de Storage que ninguna ficha usa. La frase de cifrado está en el llavero (`ecovida-backup`). |
| Ensayo Supabase | 9 migraciones aplicadas con la CLI. Historial coincidente y tildes correctas. | — |
| TLS y login técnico | Pooler con TLSv1.3 y `verify-full` usando la CA raíz 2021 de Supabase. Con una CA errónea la conexión falla. `ecovida_alert_login` solo pertenece a `ecovida_alert_sender` y tiene un límite de 2 conexiones. Se le deniega el acceso a las tablas privadas, `auth`, `site_settings`, la tabla de control e `is_admin`. | La contraseña está en el llavero `ecovida-alert-pg-REF` y nunca se ha mostrado. El pooler ignora `PGOPTIONS` y el `statement_timeout` del rol (aplica 2 min). El límite efectivo es el *timeout* de 20 s del script. |
| Cola y correo (local) | Con el canal deshabilitado, el cambio financiero se rechaza (PT503). Ya habilitado, el evento `235f4f9c-312e-4fe3-a277-67271b573ba8` se encola, se envía y queda con acuse. Una segunda ejecución no reenvía. El destinatario confirmó la recepción. | Ejecutado con `scripts/alert-probe-local.sh` y un Gmail temporal. El script local usa `/etc/ssl/cert.pem` porque el Python de python.org no incluye CA. |
| GitHub Actions (ensayo) | Repo privado `webecovid/ecovida-alertas-ensayo`, sin Cloudflare. Entorno `financial-alerts` limitado a `main` con 9 secretos. Runs `46344408346` (probe) y `46344453016` (entrega del evento `f380cd55-341d-45ba-8c92-6553c8049776`) correctos. El destinatario confirmó la recepción. CI en verde para `ecce886`. | Workflow desactivado y `ECOVIDA_ALERTS_ENABLED=false` después de la prueba. Los registros no contienen secretos. El canal financiero sigue habilitado en el ensayo. |
| Entorno local | `brew install libpq` actualizó `simdjson` y dejó `node` 25.2.0 sin poder arrancar. Se resolvió con `node` 26.13.1 global y `node@22` 22.23.5 para el proyecto. Con Node 22 pasan `npm ci`, pruebas 3/3, unittest, lint y build. | CI usa la versión 22.22.0. |

## Autorizaciones

- Fase A (copia real) y fase B (ensayo): concedidas y cerradas.
- Fase C1–C4 para `ecce886` y `ywrwzdsodpgjexkjanro`: concedida el 2026-11-30, **condicionada a AUTORIZACION_DESPLIEGUE.md**. Sin ejecutar: ver condiciones abiertas.
- C5–C9, push, merge y publicación: no autorizados.

## Condiciones abiertas antes de C2–C4

1. Las migraciones de MFA y el panel nuevo forman una entrega coordinada (MFA_OPERATIONS.md). Si se migra sin publicar el frontend (C7), el administrador actual pierde la escritura en el MVP, lo que entra en el criterio de interrupción por pérdida de acceso.
2. No hay administrador designado ni dos personas para supervisar el acceso (paso 1 y ventana, punto 1).
3. Hay que verificar en producción y en el ensayo los ajustes de Auth: registro y acceso anónimo desactivados, TOTP activo, esquemas expuestos y URL del sitio (paso 4).
4. Falta la prueba en el ensayo con dos cuentas ficticias: factor aprobado, retirada del factor y escritura bloqueada sin rol (paso 4). Solo existe la prueba local.
5. Hay que copiar la frase de cifrado y el respaldo al lugar institucional.

## Pendiente del refugio

[Recepción](RECEPCION.md) y [acta](ACTA_ENTREGA.md): ningún punto completado. Faltan los responsables, los datos de contacto y de pago, y la sustitución del Gmail temporal por el buzón institucional (ALERTAS_FINANCIERAS.md).
