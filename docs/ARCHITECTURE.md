# Arquitectura inicial

La SPA usa React, Vite y TypeScript. El punto de entrada src/main.tsx selecciona la web pública o /admin. Catalogue.tsx presenta catálogo, filtros y galería y abre el detalle en un diálogo. animals.ts consulta las fichas por páginas de 200. La sección administrativa usa Supabase Auth, una comprobación RPC y las operaciones de adminApi.ts. El control de versión de cada ficha detecta ediciones concurrentes.

PostgreSQL conserva las fichas y las rutas de las fotos. El bucket animal-photos es privado. Las políticas públicas consultan la visibilidad de la ficha vinculada. Las operaciones administrativas de tablas y Storage comparten private.is_admin(). Se conservará ese punto para reforzar la autorización. El navegador redimensiona las imágenes a un máximo de 1600 píxeles y rechaza archivos que superen 5 MiB.

El repositorio define CI en GitHub Actions y cabeceras en public/_headers. El README describe el despliegue de dist en Cloudflare Pages. Las cuentas y los ajustes alojados quedan pendientes de verificación autorizada. La integración de desarrollo con DeepSeek es local y no forma parte del sitio desplegado.
