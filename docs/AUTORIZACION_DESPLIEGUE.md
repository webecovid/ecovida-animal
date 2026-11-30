# Autorización de despliegue de Ecovida Animal

Empieza en este punto de control local. La V1.1–V1.3 y sus pruebas figuran en la [auditoría final](AUDITORIA_FINAL.md). La [validación visual posterior](VALIDACION_VISUAL.md) cierra la comprobación pendiente de responsables y QR. La decisión de producción sigue pendiente. Usa la [lista de recepción](RECEPCION.md) para registrar los resultados.

## Antes de pedir autorización de producción

| Orden | Acción y resultado exigido | Intervención, accesos o datos |
| --- | --- | --- |
| 1 | Designar responsable y suplente para Supabase, GitHub, Cloudflare y el buzón financiero. Confirmar la referencia Supabase y el origen HTTPS del refugio. | **Tú o el refugio.** Indicar responsables, referencia de proyecto y dominio. Los custodios deben poder entrar en cada servicio. |
| 2 | Confirmar el contenido que se publicará y mantener oculto lo que falte verificar. | **Refugio.** Confirmar los dos WhatsApp, correo público y redes. Confirmar banco, titular, cuenta, CCI, Yape, Plin y destinatario del QR. Entregar el PNG autorizado por canal privado y cotejar su destino en la aplicación bancaria. |
| 3 | Preparar un ensayo aislado. Mantener manuales las publicaciones de producción en Cloudflare. Revisar en GitHub acciones automáticas y verificar que ninguna ruta de ensayo las conecta a Supabase de producción. | **Tú.** Autorizar previamente cualquier push de ensayo y uso de cuentas externas. **Operador.** Acceso GitHub y Cloudflare. Para datos de ensayo usar un proyecto Supabase separado, un preview y datos ficticios. Si GitHub Actions exige la rama por defecto, hacer la prueba programada solo con destino aislado y con el despliegue automático de producción ya pausado. |
| 4 | Aplicar al destino de ensayo las migraciones en el orden indicado abajo. Confirmar registro público y anónimo desactivados, TOTP habilitado, exposición limitada a los esquemas requeridos y RLS. Crear dos cuentas ficticias y probar acceso con factor aprobado, retirada del factor y escritura bloqueada sin rol. Verificar CI de la misma revisión. | **Operador.** Acceso a Supabase de ensayo y GitHub. Entregar solo URL y clave publicable al frontend. Las claves privadas quedan en los servicios o gestor institucional. |
| 5 | Restaurar una copia completa en un destino aislado. Registrar versión, recuentos, hashes de fotos, acceso de responsables y tiempo de recuperación. Completar el simulacro de [respaldos](RESPALDOS.md). | **Operador y suplente.** Acceso restringido al respaldo cifrado. Si se requiere una copia real o acceso de lectura al proyecto productivo, **tú** debes autorizarlo por separado. |
| 6 | Comprobar el canal independiente. Crear el rol técnico dedicado en el entorno de ensayo, configurar TLS y SMTP, ejecutar `probe` y confirmar recepción. Habilitar la publicación financiera en el ensayo, generar un evento ficticio y comprobar cola, acuse y correo en el buzón elegido. | **Tú o el refugio.** Designar buzón de confianza y remitente y confirmar cuotas o costes. **Custodios.** Acceder a GitHub, PostgreSQL y SMTP. Cargar los secretos en el entorno protegido `financial-alerts`, según el [procedimiento](ALERTAS_FINANCIERAS.md). **Buzón.** Confirmar recepción con el ID del evento. |
| 7 | Ensayar la operación del refugio. El administrador usa el panel, el superadministrador revisa y restaura un cambio ficticio y el suplente explica cómo recuperar acceso. Registrar evidencias y firmar el acta de recepción. | **Refugio.** Participan responsables designados. Completar la [recepción](RECEPCION.md) y el [acta](ACTA_ENTREGA.md). |
| 8 | Autorizar expresamente publicación y migración coordinadas para el commit revisado. Registrar ventana, persona que decide y criterio de interrupción. | **Tú.** Dar autorización de push, migración y publicación para el commit acordado y el proyecto verificado. |

### Migraciones que debe comparar el operador

Compara el historial remoto con la siguiente lista y revisa la salida de `supabase db push --dry-run` en el proyecto enlazado. Si el SQL de catálogo se ejecutó anteriormente en el editor y falta en el historial, verifica que coincide con el esquema instalado y reconcilia el historial antes de seguir. La migración inicial se ejecuta una sola vez.

1. `20261124000000_catalog.sql`
2. `20261129000000_admin_mfa.sql`
3. `20261129001000_mfa_enrollment.sql`
4. `20261130000000_site_settings.sql`
5. `20261130000100_site_settings_rpc.sql`
6. `20261130000200_financial_alerts.sql`
7. `20261130000300_settings_fields.sql`
8. `20261130000400_staff.sql`

## En la ventana aprobada

1. **Operador de Supabase.** Comprueba otra vez referencia, historial y copia cifrada. Prepara dos personas autorizadas para supervisar el acceso. Configura Auth y aplica únicamente las migraciones pendientes. Los administradores existentes necesitan un factor aprobado para volver a operar.
2. **Custodio de GitHub.** Sube solo el commit autorizado y comprueba CI. Mantén la publicación de producción bajo control manual hasta completar la verificación coordinada. Configura el login técnico de producción y el entorno protegido de alertas. Ejecuta el aviso de prueba y confirma la consulta de la cola antes de habilitar cambios financieros.
3. **Custodio de Cloudflare.** Configura `npm run build`, salida `dist`, Node de `.node-version`, URL Supabase de producción, su clave publicable y `VITE_PUBLIC_ORIGIN`. Usa `VITE_WHATSAPP` únicamente si el refugio confirma que desea un contacto inicial público. Publica el commit aprobado junto con las migraciones.
4. **Operador y refugio.** Aprueban el factor inicial por canal independiente, prueban acceso y cierre, revisan el dominio y el catálogo como visitante y publican los valores de contacto y pago confirmados. El custodio correlaciona el primer aviso financiero con el historial. Anota commit, resultado y hora.
5. **Responsable de la publicación.** Si falla un control, pausa el lanzamiento. Si falla la entrega financiera, el operador deshabilita nuevas publicaciones financieras y conserva los eventos pendientes. Si los datos ya publicados necesitan reversión, revisa la última versión segura con el responsable y usa el procedimiento de recuperación acordado. Cualquier restauración productiva requiere su propia autorización.

Introduce contraseñas y tokens directamente en el gestor o panel protegido. El repositorio, los adjuntos de recepción y el chat deben contener solo identificadores públicos o evidencia anonimizada.
