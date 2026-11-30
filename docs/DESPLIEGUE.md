# Despliegue de Ecovida Lean

Retomar desde aquí. Rama `lean`, creada desde el MVP publicado (`9f4b08d`). La versión V1.3 completa se conserva en la etiqueta `v1.3-completa` (`02dc1d3`) y en la rama `release/v1.3`. Su registro está en `docs/DESPLIEGUE_REGISTRO.md` de esa etiqueta.

Producción: Supabase `ywrwzdsodpgjexkjanro` y Cloudflare Pages (dominio `pages.dev`). Ensayo: Supabase `scmcklebpywcujvxwvay` y el repo privado `webecovid/ecovida-alertas-ensayo`. Ambos se conservan. El 2026-11-30, con autorización, la base del ensayo se reseteó al esquema Lean y su registro público se desactivó. El repo de ensayo conserva el workflow de V1.3, desactivado.

## Estrategia

Se partió del MVP publicado y se incorporó solo lo útil de V1.1–V1.3. Producción ya ejecuta el MVP y solo tiene aplicado el catálogo, así que Lean requiere **una migración** (la corrección de codificación) en lugar de ocho y queda a menos de 200 líneas del código en servicio.

| Incorporado de V1.3 | Eliminado |
| --- | --- |
| URLs de fichas, foco y teclado, contraste, carga diferida del panel, SEO (canonical, Open Graph, robots, sitemap), corrección de codificación, scripts de respaldo y recuperación | MFA del panel, aprobación de factores, MFA reciente, edición financiera, historial, alertas, SMTP, login técnico, cola y workflow |

Los teléfonos y destinos de pago pasan a variables de Cloudflare validadas en el build, y el QR a un archivo estático en `public/qr/`. Desaparecen del bundle los datos bancarios de ejemplo que tenía el MVP.

## Hallazgos vigentes de V1.3

- **Codificación del catálogo:** las tildes de producción están mal codificadas (`PequeÃ±o`), por lo que hoy se rechazan las fichas «Pequeño». Lo corrige la migración `20261201000000_fix_catalog_encoding.sql`, comprobada en local sobre el estado reproducido de producción y en el proyecto de ensayo.
- **Divergencias de plataforma aceptadas:** `rls_auto_enable`/`ensure_rls`, privilegios por defecto más estrictos y `service_role` sin DML.
- **Respaldo y recuperación:** el respaldo real de producción (`~/EcovidaRespaldos/ecovida-ywrwzdsodpgjexkjanro-20261130T023640Z.tar.gpg`) se restauró en un stack aislado con `RESULTADO=OK`. Hay 13 objetos de Storage sin ficha: revisarlos con el refugio antes de limpiarlos.
- **Conexión directa:** el host directo de la base de datos solo tiene IPv6. Para conectarse desde GitHub Actions u otros servicios externos hay que usar el pooler.

## Verificación de Lean (2026-11-30, Claude Code)

| Prueba | Resultado |
| --- | --- |
| Pruebas unitarias, lint y build con Node 22.23.5 | 3/3, sin errores |
| Build sin variables | No contiene datos bancarios. Las secciones no configuradas se ocultan. |
| Build con valores no válidos | Se rechazan Yape incorrecto, CCI incorrecto, QR externo y QR inexistente |
| Integración en un stack local desechable con el esquema Lean | Auth con contraseña, catálogo, RLS, Storage y cierre de sesión OK. Registro público rechazado (`signup_disabled`). |
| Integración contra Supabase alojado (ensayo con esquema Lean, `scripts/supabase-integration.mjs` sin modificar) | OK. Las dos cuentas ficticias se eliminaron después (0 usuarios, 0 fichas, 0 objetos). |
| Escrituras posibles para un administrador (producción, solo lectura) | Únicamente `public.animals` y el bucket privado `animal-photos`. No existe ninguna tabla ni función con datos de contacto o pago. |

Queda un riesgo residual de contenido: un administrador podría escribir texto engañoso en la historia de una ficha. Se muestra como texto plano, no como destino de pago. Tras el cambio, el ensayo de recuperación no se repitió, porque los scripts y el esquema del respaldo no cambiaron.

## Comprobaciones previas en producción (2026-11-30, solo lectura)

- **Historial:** remoto vacío. Pendientes: `20261124000000` y `20261201000000`.
- **Auth:** registro y acceso anónimo desactivados y Data API sin `private`. TOTP disponible pero no exigido. **La Site URL es `http://localhost:3000`:** hay que cambiarla a `https://ecovida-animal.pages.dev` porque los enlaces de recuperación de contraseña apuntan a localhost.
- **Cloudflare:** Pages está conectado por Git, y `9f4b08d` (main) y `50aa942` (`release/v1.3`) se desplegaron automáticamente. El push de `lean` no generó preview. Desde aquí no se puede ver si el despliegue automático de producción está desactivado: debe confirmarlo el custodio.
- **Sitio publicado:** el bundle actual muestra los datos de donación de ejemplo del MVP (Yape `999999999`, cuenta `000-00000000-0-00`, «Nombre del titular»). Lean los elimina al publicarse.
- **Paso 1:** push de `lean`, `release/v1.3` y la etiqueta `v1.3-completa`. PR #1 abierto con CI en verde.

## Pasos 3–5 en producción (2026-11-30, autorizados)

Antes de empezar se confirmaron la Site URL (`https://ecovida-animal.pages.dev`, sin redirecciones adicionales; verificada por CLI) y la desactivación de los despliegues automáticos y de preview en Cloudflare (confirmada por el responsable).

| Paso | Resultado |
| --- | --- |
| 3. Respaldo | `~/EcovidaRespaldos/ecovida-ywrwzdsodpgjexkjanro-20261130T033315Z.tar.gpg`: hash externo y manifiesto interno OK, 9 fichas, 22 objetos. |
| 4. Historial y migración | `migration repair --status applied 20261124000000`. El dry-run listó solo `20261201000000`, que se aplicó. El historial remoto coincide con el local. |
| 5. Verificación | Restricción y función sin tildes corruptas. Recuentos idénticos al respaldo. RLS activo en `public.animals` y `private.admins`. Bucket privado sin cambios. El esquema `public`/`private` es idéntico al del ensayo Lean, salvo la función de plataforma `rls_auto_enable`. |

El panel del MVP en servicio sigue funcionando con contraseña: la migración no cambia el acceso.

## Plan de despliegue (requiere autorización expresa)

| # | Acción | Responsable | Si falla |
| --- | --- | --- | --- |
| 1 | Revisar y aprobar la rama `lean`. Push de `lean` y de la etiqueta `v1.3-completa`. PR hacia `main` con CI en verde. | Tú | No se sigue |
| 2 | Comprobar Auth de producción: registro y acceso anónimo desactivados, Email activo, Site URL y redirecciones solo `https://<proyecto>.pages.dev`, y Data API con `public` como único esquema propio (sin `private`). | Tú | No se sigue |
| 3 | Respaldo cifrado inmediatamente antes de migrar (`scripts/backup-supabase.sh ywrwzdsodpgjexkjanro`). | Operador | No se sigue |
| 4 | `supabase migration repair --status applied 20261124000000 --remote`, después dry-run (debe listar solo `20261201000000`) y `supabase db push --remote`. | Operador | Parar. La restauración requiere una autorización aparte. |
| 5 | Verificar en producción: «Pequeño» correcto, mismos recuentos que el respaldo, RLS activo y esquema igual al de Lean local. | Operador | Parar |
| 6 | Merge del PR. En Cloudflare: despliegue automático desactivado, build `npm run build`, salida `dist`, Node 22.22.0, variables del README (solo valores confirmados) y publicación manual. | Tú | Volver al despliegue anterior en Cloudflare |
| 7 | Verificar como visitante: catálogo, fotos, URLs de fichas, que no aparezcan fichas ocultas, datos no configurados ocultos, robots y sitemap. En el panel: alta, edición, ocultación y eliminación de una ficha ficticia, y cuenta sin rol bloqueada. | Operador y tú | Volver al despliegue anterior |

La migración no modifica el acceso. El panel actual sigue funcionando con contraseña antes y después del paso 4, así que la base de datos y el frontend pueden publicarse por separado sin que nadie pierda el acceso.

Criterio de interrupción: cualquier pérdida de datos, error de migración, discrepancia de esquema, fallo de seguridad o pérdida de acceso.

## Pendiente

- El refugio debe designar responsable y suplente, confirmar los datos de contacto y pago y entregar el QR oficial ([RECEPCION.md](RECEPCION.md)). Ningún punto está completado.
- Copiar la frase de cifrado (llavero `ecovida-backup`) y los respaldos al lugar institucional.
- Cuando se acepte Lean, decidir si se eliminan el proyecto de ensayo, el repo `ecovida-alertas-ensayo` y las entradas de llavero `ecovida-alert-*`, y revocar la contraseña de aplicación del Gmail temporal.
