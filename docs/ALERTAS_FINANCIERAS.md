# Avisos financieros fuera del panel

El plan exige avisar a un correo de confianza cuando se publica o restaura un destino de donación. El aviso del historial solo lo ve quien abre el panel. El correo de contacto público tampoco sirve como destinatario de seguridad.

## Opciones para el refugio

| Opción | Requisitos y límites |
| --- | --- |
| Usar el correo institucional existente | Un operador designa un buzón independiente y autoriza el envío por SMTP con TLS. Un proceso programado lee únicamente identificadores de eventos. Se debe confirmar que el proveedor permite SMTP, sus cuotas y la recepción. |
| Usar un proveedor transaccional | Requiere autorizar proveedor, remitente y tratamiento de direcciones. Deben comprobarse límites y coste antes de crear una cuenta. |
| Revisión manual del historial | Sirve como comprobación adicional. Carece de notificación independiente. |

La decisión de contratar un servicio o habilitar un remitente real corresponde al refugio. Para el ensayo local se permite usar datos ficticios y un receptor de pruebas. El buzón de confianza y las credenciales pertenecen al operador por un canal separado del panel. Una aceptación por el servidor SMTP acredita la entrega al servidor. La puesta en servicio requiere que el responsable confirme también que recibió el aviso en su buzón.

## Preparación por el operador

1. Identifica al custodio del buzón, su suplente y el remitente institucional. Comprueba que el buzón funciona por un canal distinto de los datos editables del sitio.
2. En PostgreSQL crea mediante el gestor de credenciales un login técnico dedicado, sin privilegios administrativos. Concédele únicamente pertenencia a `ecovida_alert_sender`. Nunca reutilices `postgres`, `service_role` ni una cuenta del refugio para el envío.
3. Configura el entorno protegido de GitHub Actions `financial-alerts`. El workflow enumera los secretos de conexión de PostgreSQL y SMTP, el certificado raíz del servidor PostgreSQL, el remitente y el destinatario. Restringe el entorno a la rama por defecto, protege la rama y limita quién puede editar workflows y secretos. Activa la variable de repositorio `ECOVIDA_ALERTS_ENABLED=true`. Ningún valor utiliza el prefijo público `VITE_`.
4. Ejecuta el workflow manual con `probe`. Espera confirmación del custodio de que recibió el mensaje. Verifica también que una ejecución ordinaria consulta la cola con el login dedicado. Solo entonces el operador habilita los cambios financieros mediante `update private.financial_alert_control set enabled=true where singleton`. Hasta ese paso, un cambio financiero se revierte dentro de la transacción.
5. El workflow consulta los pendientes aproximadamente cada quince minutos. Un retraso del planificador, una suspensión de Actions o una caída del correo pueden demorar la entrega. Las ejecuciones con error dejan pendientes los eventos. Revisa los fallos de Actions y la antigüedad del evento pendiente más antiguo. Si el canal falla, el operador bloquea cambios nuevos con el mismo UPDATE poniendo `enabled=false` y comprueba que los pendientes llegan después de reparar el canal.
6. Un duplicado puede aparecer si el relay acepta el mensaje y falla su confirmación en PostgreSQL. Contrasta el identificador con el historial. Si el responsable desconoce el cambio, suspende la publicación financiera, verifica el destinatario bancario fuera del sitio y contacta al operador para revocar el acceso y revisar el historial. Rehabilita el canal solo después de resolver el incidente.

La configuración local aporta la cola y el emisor. El coste, la disponibilidad del programador y la recepción del correo institucional están pendientes de comprobación por sus responsables.

## Credenciales SMTP temporales del ensayo y sustitución en la entrega

El ensayo usa temporalmente un Gmail personal del operador. El código no cambia al pasar al correo institucional porque solo lee variables de entorno.

1. **Ensayo (este Mac).** Crea una contraseña de aplicación en la cuenta temporal. Guárdala en el llavero de macOS escribiéndola solo en Terminal: `security add-generic-password -s ecovida-alert-smtp -a CUENTA -w`. Haz lo mismo con el destinatario y el remitente (`-s ecovida-alert-addr -a to -w` y `-a from -w`). Ejecuta `scripts/alert-probe-local.sh REF POOLER CA.pem --probe` y después el mismo comando sin `--probe` para entregar la cola. El repositorio, los registros y el chat no contienen la dirección personal ni la contraseña.
2. **Entrega.** El custodio institucional crea su propia contraseña de aplicación o credencial SMTP y la carga directamente en el entorno protegido `financial-alerts` de GitHub (`ALERT_SMTP_HOST`, `ALERT_SMTP_USER`, `ALERT_SMTP_PASSWORD`, `ALERT_FROM`, `ALERT_TO`). Ejecuta `probe` y el responsable confirma la recepción.
3. **Retirada de lo temporal.** Revoca la contraseña de aplicación del Gmail personal en su cuenta de Google y borra las entradas del llavero (`security delete-generic-password -s ecovida-alert-smtp`, y `-s ecovida-alert-addr -a to` y `-a from`). Comprueba que ningún secreto de GitHub conserva la cuenta personal. Anota en el registro la fecha de la sustitución sin escribir la dirección.

Conexión del login técnico: Supabase solo publica el host directo por IPv6, así que GitHub Actions usa el pooler de sesión (`aws-N-REGION.pooler.supabase.com:5432`, usuario `ecovida_alert_login.REF`) con `verify-full` y el certificado *Supabase Root 2021 CA*. El pooler ignora `PGOPTIONS`. El límite efectivo de cada consulta es el *timeout* de 20 s del script.
