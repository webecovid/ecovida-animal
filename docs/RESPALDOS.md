# Copias de seguridad y recuperación

Los scripts `scripts/backup-supabase.sh` y `scripts/restore-rehearsal.sh` automatizan la copia cifrada y el ensayo de recuperación. El 2026-11-30 se restauró una copia real de producción en un stack local aislado: 9 fichas y 22 objetos, con recuentos y hashes idénticos (ver [DESPLIEGUE.md](DESPLIEGUE.md)).

## Quién guarda y quién puede recuperar

El refugio designa un responsable y un suplente con acceso a GitHub, Supabase, Cloudflare y al gestor institucional de credenciales. El operador guarda copias cifradas en un lugar institucional distinto de esas cuentas, con acceso limitado. Conserva la fecha, el commit, la lista de migraciones, los totales por tabla y bucket y un manifiesto SHA-256. Los archivos pueden contener datos de Auth, por lo que se custodian como credenciales. La organización acuerda periodicidad y retención. Toma una copia antes de cada migración o cambio importante.

## Qué copiar

1. Programa una ventana sin ediciones y registra el commit. Ejecuta `scripts/backup-supabase.sh REFERENCIA` en un Mac con Supabase CLI enlazada al proyecto. Exporta las fichas, la lista de responsables y las cuentas de Auth sin sesiones ni tokens. Conserva también los esquemas y la configuración versionada. Las herramientas de exportación de datos de PostgreSQL no copian los bytes de Storage.
2. Descarga el bucket privado `animal-photos` preservando cada ruta. Con Supabase CLI y el proyecto ya comprobado, usa `supabase storage cp --recursive ss:///animal-photos/ RUTA_DESTINO --remote=REFERENCIA_CONFIRMADA`. Comprueba que cada ruta referenciada por una ficha está en el manifiesto. Registra los objetos sin ficha por separado.
3. Guarda las instrucciones de recreación de cuentas y los nombres de los secretos y variables de cada servicio. Desde un proyecto nuevo, recrea las cuentas y aprueba sus factores de forma supervisada. Recupera valores de los secretos desde el gestor institucional y rota los que puedan haber quedado expuestos. El operador también conserva el procedimiento para restablecer el canal de alertas.

## Recuperar y comprobar

1. Usa un destino desechable con el mismo esquema. Aplica las migraciones del commit y compara los hashes de la copia.
2. Carga primero los objetos en sus rutas. Restaura después las fichas desde una copia validada. Revisa la correspondencia de UUID antes de recuperar responsables. `scripts/restore-rehearsal.sh RESPALDO.tar.gpg` hace estos pasos en un stack local y compara recuentos, hashes, fotos vinculadas, RLS y lectura anónima.
3. Comprueba recuentos, hashes, estado de adopción, fotografías, registros históricos, lectura pública y acceso al panel con la cuenta del responsable. Inicia sesión además con una cuenta sin rol y confirma que sigue sin poder escribir.
4. Registra duración, datos recuperados, incidentes y criterio para dar por terminado el ensayo. Un cambio de destino en producción necesita aprobación del refugio.

Los datos de contacto y donación no están en la base: se recuperan desde las variables de Cloudflare Pages y el QR desde `public/qr/` en Git.
