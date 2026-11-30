# Ecovida Animal

Catálogo de adopción y panel privado en React, Vite y TypeScript. El sitio público vive en `/` y el acceso para el refugio en `/admin`. La base y las fotos usan Supabase, y Cloudflare Pages sirve el frontend desde GitHub.

La copia original está en [legacy/index.html](legacy/index.html), con su logo al lado. El HTML original contenía un marcador para Google Sheets. Si el refugio tiene un catálogo anterior, facilita una exportación CSV y las fotos autorizadas para planificar la carga sin cambiar la fuente. No subas archivos con información privada al repositorio.

## Arranque local

Requiere Node 22.18 o posterior en la rama 22, o Node 24 o posterior. Se recomienda usar la versión de `.node-version`.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

| Variable | Valor |
| --- | --- |
| `VITE_SUPABASE_URL` | URL base del proyecto, por ejemplo `https://<ref>.supabase.co`. El servidor de desarrollo también admite Supabase en localhost. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clave pública `sb_publishable_…` del diálogo **Connect** de Supabase. Para entornos anteriores se admite una clave JWT `anon`. |
| `VITE_WHATSAPP` | Número institucional en formato internacional, solo dígitos. Si queda vacío se ocultan los enlaces de WhatsApp. |
| `VITE_PUBLIC_ORIGIN` | Origen HTTPS público confirmado, sin ruta. Habilita canonical, Open Graph y sitemap de portada. |

Las variables `VITE_` usadas por la aplicación son públicas. El build rechaza las claves privilegiadas en la variable de Supabase. Mantén contraseñas, tokens de administración y claves secretas fuera de la configuración del frontend. Sin la URL y la clave pública, la interfaz indica que falta configurar Supabase.

## Preparar Supabase

El operador verifica que el proyecto y la copia de seguridad corresponden al refugio. En Auth desactiva el registro público y el acceso anónimo, habilita el proveedor de correo y la incorporación y verificación TOTP. La Data API expone únicamente el esquema público de la aplicación. Las migraciones de [supabase/migrations](supabase/migrations) se aplican en orden de nombre. Cada una concede sus permisos explícitamente. Para una instalación existente, compara antes el historial registrado con la base instalada. Mezclar SQL Editor y la CLI sin reconciliar el historial puede volver a ejecutar DDL.

En una entrega autorizada coordina el frontend y las migraciones. Desde la migración de MFA las cuentas existentes pierden acceso hasta que un operador confirma el factor. Crea la primera cuenta confirmada mediante la administración de Auth, verifica su identidad fuera del panel y añade su UUID a la lista privada. Ejecuta el siguiente ejemplo con parámetros verificados desde el entorno de operación.

```sql
insert into private.admins (user_id) values ('UUID_VERIFICADO'::uuid)
on conflict (user_id) do nothing;
```

Completa la [aprobación del factor](docs/MFA_OPERATIONS.md). Un operador puede conceder el permiso de configuración al responsable designado con `update private.admins set can_manage_site = true where user_id = 'UUID_VERIFICADO'::uuid returning user_id`. Comprueba que devuelve exactamente la cuenta esperada. El registro y la promoción de superadministradores quedan bajo custodia del operador.

## Verificación aislada

Usa dos cuentas ficticias y un proyecto Docker local con identidad `ecovida-v11-auth` y API en el puerto 55421. El ensayo crea las cuentas en ese proyecto. Aplica allí todas las migraciones, configura TOTP y sigue [las instrucciones del ensayo](docs/MFA_OPERATIONS.md). El script de integración del MVP para proyectos alojados correspondía a la versión anterior a MFA.

```sh
npm run test:integration -- /ruta/a/supabase /ruta/al/proyecto-desechable
npm run test:integration -- /ruta/a/supabase /ruta/al/proyecto-desechable --settings
```

## Publicar en Cloudflare Pages

La publicación requiere cerrar los bloqueos del [informe de preparación](docs/AUDITORIA_FINAL.md) y obtener autorización expresa. GitHub Actions ejecuta pruebas unitarias, lint y build sin credenciales ni despliegue.

1. El responsable verifica por un canal acordado los medios de donación y los publica desde el panel con su factor aprobado. Los campos financieros ausentes se mantienen vacíos.
2. Sube el código a un repositorio de GitHub. En Cloudflare, abre **Workers & Pages → Create application → Pages → Import an existing Git repository** y autoriza ese repositorio. [Integración con GitHub](https://developers.cloudflare.com/pages/get-started/git-integration/)
3. Selecciona la rama de producción, deja la raíz en el directorio del repositorio y configura `npm run build` como comando y `dist` como salida. Usa la versión de Node de `.node-version` y añade las variables de entorno del sitio en **Production** antes de lanzar el build. La ruta `/admin` usa el comportamiento SPA de Pages. [Configuración del build](https://developers.cloudflare.com/pages/configuration/build-configuration/)
4. Si quieres recibir redirecciones de Auth en el dominio publicado, configura la URL del sitio en Supabase con la URL `pages.dev` asignada. Repite las comprobaciones del catálogo y del panel en el dominio final.

## Comprobaciones del código

```sh
npm test
npm run lint
npm run build
```

## Guías de la entrega

La [guía operativa](docs/GUIA_OPERATIVA.md) cubre catálogo, panel y configuración. Consulta [la operación de MFA](docs/MFA_OPERATIONS.md) antes de habilitar el acceso administrativo y el [acta de entrega](docs/ACTA_ENTREGA.md) antes de publicar.

La [secuencia de autorización](docs/AUTORIZACION_DESPLIEGUE.md) reúne los pasos que faltan para el despliegue y la [validación visual](docs/VALIDACION_VISUAL.md) documenta las pantallas de responsables y QR.
