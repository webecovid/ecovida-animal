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

Las variables `VITE_` usadas por la aplicación son públicas. El build rechaza las claves privilegiadas en la variable de Supabase. Mantén contraseñas, tokens de administración y claves secretas fuera de la configuración del frontend. Sin la URL y la clave pública, la interfaz indica que falta configurar Supabase.

## Configurar Supabase

1. Crea un proyecto dedicado en el plan **Free**. En los ajustes de Auth, desactiva **Allow new users to sign up** y **Allow anonymous sign-ins**. Mantén habilitado el proveedor Email para las cuentas del refugio. Este ajuste debe aplicarse también en el Dashboard del proyecto alojado. [Configuración de Auth](https://supabase.com/docs/guides/auth/general-configuration)
2. Mantén habilitada la Data API con `public` como esquema expuesto. Puedes dejar desactivada la exposición automática de tablas nuevas. Aplica una vez la migración [20261124000000_catalog.sql](supabase/migrations/20261124000000_catalog.sql) mediante la CLI de Supabase para registrar su historial. Verifica que el proyecto seleccionado sea el de Ecovida Animal antes de confirmar la migración. [Migraciones de Supabase](https://supabase.com/docs/guides/deployment/database-migrations)

   ```sh
   npx supabase login
   npx supabase link --project-ref TU_REF_DE_PROYECTO
   npx supabase db push --remote --dry-run
   npx supabase db push --remote
   ```

   En un proyecto nuevo también puedes pegar el contenido completo de la migración en **SQL Editor → New query → Run**. Elige un solo método. Si usas SQL Editor, la CLI no registra la migración automáticamente en el historial remoto.

   La migración incluye los GRANT explícitos. `anon` obtiene `USAGE` en `public` y `SELECT` sobre `public.animals`. `authenticated` obtiene esos mismos permisos, `INSERT`, `UPDATE` y `DELETE` sobre `public.animals`, y `EXECUTE` sobre `public.is_shelter_admin()`. El rol autenticado puede usar el esquema `private` y ejecutar `private.is_admin()` para resolver la comprobación, sin acceso directo a `private.admins`. Las políticas RLS siguen aplicándose a las operaciones de los dos roles. [Permisos explícitos de la Data API](https://supabase.com/docs/guides/api/securing-your-api)

3. En **Authentication → Users → Add user**, crea manualmente cada cuenta con correo, una contraseña y confirmación de correo. Comparte la contraseña mediante un canal seguro. Copia el UUID de la cuenta y ejecuta esto en **SQL Editor**, sustituyendo el valor de ejemplo por su UUID.

   ```sql
   insert into private.admins (user_id)
   values ('00000000-0000-0000-0000-000000000000')
   on conflict do nothing;
   ```

   Para revocar el acceso al panel y las escrituras, elimina el UUID de `private.admins`. Mantén el esquema `private` fuera de los esquemas expuestos por la API.

4. En `.env.local`, configura la URL, la clave pública y el WhatsApp. Abre `/admin`, ingresa con el usuario autorizado y crea una ficha de prueba. Verifica edición de estado, portada, foto y cierre de sesión. En una ventana privada verifica que las fichas visibles y sus fotos carguen y que una ficha en estado **Oculto** no aparezca.

La migración crea `public.animals` y un bucket privado `animal-photos`. Las políticas RLS limitan la escritura a los UUID autorizados y permiten leer las fichas visibles y las fotos vinculadas a ellas. Usa solo datos y fotos publicables. El panel admite hasta ocho fotos JPG, PNG o WebP de 5 MB por ficha y las vuelve a codificar para omitir metadatos de origen. **Oculto** retira la ficha del catálogo sin borrarla. Si una operación de Storage falla a mitad del proceso, el panel puede avisar sobre archivos sin vincular que requieren revisión.

## Verificar el proyecto real

Usa el proyecto alojado antes de conectar Pages. En `Authentication → Users`, crea una segunda cuenta confirmada sin añadirla a `private.admins`. En `.env.local` configura la URL y la clave `sb_publishable_…` del proyecto. Crea `.env.integration.local` en la raíz con estas variables para las dos cuentas de prueba.

```dotenv
TEST_ADMIN_EMAIL=
TEST_ADMIN_PASSWORD=
TEST_MEMBER_EMAIL=
TEST_MEMBER_PASSWORD=
```

Estos archivos están ignorados por Git. Las credenciales de prueba son locales y no forman parte de las variables de Pages ni del workflow de GitHub. El script usa la clave pública y las sesiones de prueba. Crea una ficha y una foto temporales, comprueba los permisos de lectura y escritura con tres roles y verifica el cierre de las sesiones. Solo elimina sus propios datos de prueba. Si la limpieza falla, muestra el identificador para revisarla.

```sh
npm run test:integration
```

## Publicar en Cloudflare Pages

Continúa con la publicación después de que pase la integración con el proyecto real. GitHub Actions ejecuta pruebas unitarias, lint y build sin credenciales ni despliegue.

1. Revisa los valores de ejemplo de donaciones y el contenido institucional de [src/siteConfig.ts](src/siteConfig.ts). Sustituye los valores que correspondan. Deja vacíos el número Yape/Plin y los campos de cuenta/CCI si todavía no están confirmados.
2. Sube el código a un repositorio de GitHub. En Cloudflare, abre **Workers & Pages → Create application → Pages → Import an existing Git repository** y autoriza ese repositorio. [Integración con GitHub](https://developers.cloudflare.com/pages/get-started/git-integration/)
3. Selecciona la rama de producción, deja la raíz en el directorio del repositorio y configura `npm run build` como comando y `dist` como salida. Usa la versión de Node de `.node-version` y añade las tres variables de entorno del sitio en **Production** antes de lanzar el build. La ruta `/admin` usa el comportamiento SPA de Pages. [Configuración del build](https://developers.cloudflare.com/pages/configuration/build-configuration/)
4. Si quieres recibir redirecciones de Auth en el dominio publicado, configura la URL del sitio en Supabase con la URL `pages.dev` asignada. Repite las comprobaciones del catálogo y del panel en el dominio final.

## Comprobaciones del código

```sh
npm test
npm run lint
npm run build
```
