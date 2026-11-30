# Copias de seguridad y recuperación

Una ficha y su foto se recuperaron en Supabase local. Esa prueba verifica la técnica y la integridad del archivo. El simulacro de un proyecto completo queda pendiente para la persona operadora del refugio.

## Quién guarda y quién puede recuperar

El refugio designa un responsable y un suplente con acceso a GitHub, Supabase, Cloudflare y al gestor institucional de credenciales. El operador guarda copias cifradas en un lugar institucional distinto de esas cuentas, con acceso limitado. Conserva la fecha, el commit, la lista de migraciones, los totales por tabla y bucket y un manifiesto SHA-256. Los archivos pueden contener datos de Auth, por lo que se custodian como credenciales. La organización acuerda periodicidad y retención. Toma una copia antes de cada migración o cambio importante.

## Qué copiar

1. Programa una ventana sin ediciones y registra el commit. Exporta los datos de las fichas, la configuración pública, el historial privado y la lista de responsables mediante una conexión PostgreSQL controlada por el operador. Conserva también los esquemas y la configuración versionada. Las herramientas de exportación de datos de PostgreSQL no copian los bytes de Storage.
2. Descarga el bucket privado `animal-photos` preservando cada ruta. Con Supabase CLI y el proyecto ya comprobado, usa `supabase storage cp --recursive ss:///animal-photos/ RUTA_DESTINO --remote=REFERENCIA_CONFIRMADA`. Comprueba que cada ruta referenciada por una ficha está en el manifiesto. Registra los objetos sin ficha por separado.
3. Guarda las instrucciones de recreación de cuentas y los nombres de los secretos y variables de cada servicio. Desde un proyecto nuevo, recrea las cuentas y aprueba sus factores de forma supervisada. Recupera valores de los secretos desde el gestor institucional y rota los que puedan haber quedado expuestos. El operador también conserva el procedimiento para restablecer el canal de alertas.

## Recuperar y comprobar

1. Usa un destino desechable con el mismo esquema. Aplica las migraciones del commit y compara los hashes de la copia.
2. Carga primero los objetos en sus rutas. Restaura después fichas y ajustes desde una copia validada. Revisa el historial y la correspondencia de UUID antes de recuperar responsables. Mantén los avisos deshabilitados hasta haber verificado conexión y destinatario. Una restauración de una instalación completa requiere una decisión del operador sobre la cola histórica para evitar notificaciones duplicadas.
3. Comprueba recuentos, hashes, estado de adopción, fotografías, registros históricos, lectura pública y acceso a través de MFA. Inicia sesión además con una cuenta sin rol y confirma que sigue sin poder escribir.
4. Registra duración, datos recuperados, incidentes y criterio para dar por terminado el ensayo. Un cambio de destino en producción necesita aprobación del refugio.

Para corregir solo una configuración usa el historial del panel. Revisa los valores anterior y nuevo y confirma con MFA reciente cuando afecte a donaciones. Esa operación registra un evento y genera un aviso independiente.
